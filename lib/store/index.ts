import "server-only";
import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_WATCHLIST, SAMPLE_GOAL, SECTORS } from "../sample-data";
import type { BriefSlot, CalendarEvent, CalendarRecord, DiaryEntry, GoalState, Settings } from "../types";

/**
 * 저장소. 화면·API 코드는 Store 인터페이스만 쓴다.
 * - Supabase 환경변수가 있으면 Supabase(Postgres)에 저장
 * - 없으면 로컬 파일(.data/local-db.json)에 저장 → npm run dev 만으로 바로 동작
 * 모든 행은 user_id 로 나뉜다. 지금은 로그인이 없어서 DEFAULT_USER_ID 한 명만 쓴다.
 */

export const DEFAULT_USER_ID = process.env.DEFAULT_USER_ID || "00000000-0000-0000-0000-000000000001";

export interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}
export interface KakaoToken {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}
export interface SavedBrief {
  date: string;
  slot: BriefSlot;
  headline: string;
  createdAt: string;
}

export interface Store {
  kind: "supabase" | "local";
  getSettings(): Promise<Settings>;
  saveSettings(patch: Partial<Settings>): Promise<Settings>;
  getDiary(date: string): Promise<DiaryEntry | null>;
  listDiary(limit?: number): Promise<DiaryEntry[]>;
  saveDiary(entry: DiaryEntry): Promise<void>;
  getGoal(): Promise<GoalState | null>;
  addDeposit(month: string, amount: number): Promise<void>;
  addProfit(month: string, amount: number): Promise<void>;
  listRecords(): Promise<CalendarRecord[]>;
  saveRecord(r: CalendarRecord): Promise<void>;
  listCustomEvents(): Promise<CalendarEvent[]>;
  addCustomEvent(e: CalendarEvent): Promise<void>;
  saveBrief(b: SavedBrief): Promise<void>;
  listPushSubs(): Promise<PushSub[]>;
  addPushSub(s: PushSub): Promise<void>;
  removePushSub(endpoint: string): Promise<void>;
  getKakaoToken(): Promise<KakaoToken | null>;
  saveKakaoToken(t: KakaoToken | null): Promise<void>;
  /** 외부 API 토큰 캐시 (KIS 접근 토큰 24시간) */
  getApiToken(provider: string): Promise<{ token: string; expiresAt: number } | null>;
  saveApiToken(provider: string, token: string, expiresAt: number): Promise<void>;
}

export const DEFAULT_SETTINGS: Settings = {
  displayName: "루시",
  briefTimes: { "0730": "07:30", "0910": "09:10", "1200": "12:00", "1700": "17:00" },
  pushEnabled: false,
  kakaoEnabled: false,
  trackedSectors: SECTORS.filter((s) => s.tracked).map((s) => s.id),
  watchlist: DEFAULT_WATCHLIST,
  onboarded: false,
};

// ───────────────────────── 로컬 파일 저장소 ─────────────────────────

interface LocalDb {
  settings: Settings;
  diary: DiaryEntry[];
  /** null 이면 아직 직접 기록한 적 없음 → 샘플 목표 사용 */
  goal: GoalState | null;
  records: CalendarRecord[];
  customEvents: CalendarEvent[];
  briefs: SavedBrief[];
  pushSubs: PushSub[];
  kakao: KakaoToken | null;
  apiTokens: Record<string, { token: string; expiresAt: number }>;
}

// Vercel 서버는 프로젝트 폴더에 쓸 수 없어서 임시 폴더를 써요(인스턴스가 바뀌면 사라짐 → 배포에선 Supabase 권장).
const DB_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), "morning-note", "local-db.json")
  : path.join(process.cwd(), ".data", "local-db.json");
const emptyDb = (): LocalDb => ({
  settings: DEFAULT_SETTINGS,
  diary: [],
  goal: null,
  records: [],
  customEvents: [],
  briefs: [],
  pushSubs: [],
  kakao: null,
  apiTokens: {},
});

let memoryDb: LocalDb | null = null;

async function readDb(): Promise<LocalDb> {
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDb>;
    const base = emptyDb();
    return { ...base, ...parsed, settings: { ...base.settings, ...parsed.settings } };
  } catch {
    return memoryDb ?? emptyDb();
  }
}

async function writeDb(db: LocalDb) {
  memoryDb = db;
  try {
    await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // 읽기 전용 환경(서버리스)에서는 메모리에만 둔다.
  }
}

async function update(fn: (db: LocalDb) => void) {
  const db = await readDb();
  fn(db);
  await writeDb(db);
  return db;
}

const localStore: Store = {
  kind: "local",
  async getSettings() {
    return (await readDb()).settings;
  },
  async saveSettings(patch) {
    const db = await update((d) => {
      d.settings = { ...d.settings, ...patch };
    });
    return db.settings;
  },
  async getDiary(date) {
    return (await readDb()).diary.find((d) => d.date === date) ?? null;
  },
  async listDiary(limit = 30) {
    return (await readDb()).diary.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
  },
  async saveDiary(entry) {
    await update((d) => {
      d.diary = d.diary.filter((x) => x.date !== entry.date);
      if (entry.body.trim()) d.diary.push(entry);
    });
  },
  async getGoal() {
    return (await readDb()).goal;
  },
  async addDeposit(month, amount) {
    await update((d) => {
      const g = d.goal ?? structuredClone(SAMPLE_GOAL);
      const found = g.deposits.find((x) => x.month === month);
      if (found) found.amount += amount;
      else g.deposits.push({ month, amount });
      d.goal = g;
    });
  },
  async addProfit(month, amount) {
    await update((d) => {
      const g = d.goal ?? structuredClone(SAMPLE_GOAL);
      const found = g.profits.find((x) => x.month === month);
      if (found) found.amount += amount;
      else g.profits.push({ month, amount });
      g.todayProfit = amount;
      d.goal = g;
    });
  },
  async listRecords() {
    return (await readDb()).records;
  },
  async saveRecord(r) {
    await update((d) => {
      d.records = d.records.filter((x) => !(x.eventId === r.eventId && x.date === r.date));
      d.records.push(r);
    });
  },
  async listCustomEvents() {
    return (await readDb()).customEvents;
  },
  async addCustomEvent(e) {
    await update((d) => {
      d.customEvents.push(e);
    });
  },
  async saveBrief(b) {
    await update((d) => {
      d.briefs = [b, ...d.briefs.filter((x) => !(x.date === b.date && x.slot === b.slot))].slice(0, 200);
    });
  },
  async listPushSubs() {
    return (await readDb()).pushSubs;
  },
  async addPushSub(s) {
    await update((d) => {
      d.pushSubs = [...d.pushSubs.filter((x) => x.endpoint !== s.endpoint), s];
    });
  },
  async removePushSub(endpoint) {
    await update((d) => {
      d.pushSubs = d.pushSubs.filter((x) => x.endpoint !== endpoint);
    });
  },
  async getKakaoToken() {
    return (await readDb()).kakao;
  },
  async saveKakaoToken(t) {
    await update((d) => {
      d.kakao = t;
    });
  },
  async getApiToken(provider) {
    return (await readDb()).apiTokens[provider] ?? null;
  },
  async saveApiToken(provider, token, expiresAt) {
    await update((d) => {
      d.apiTokens[provider] = { token, expiresAt };
    });
  },
};

// ───────────────────────── Supabase 저장소 ─────────────────────────

// 다른 앱과 같은 Supabase 프로젝트를 나눠 써도 섞이지 않게 표 이름 앞에 붙여요(기본 mn_).
const TABLE_PREFIX = process.env.SUPABASE_TABLE_PREFIX ?? "mn_";

function supabaseStore(client: SupabaseClient): Store {
  const sb = { from: (table: string) => client.from(TABLE_PREFIX + table) };
  const uid = DEFAULT_USER_ID;

  async function ensureProfile() {
    await sb.from("profiles").upsert({ id: uid }, { onConflict: "id", ignoreDuplicates: true });
  }

  return {
    kind: "supabase",
    async getSettings() {
      const { data } = await sb.from("settings").select("*").eq("user_id", uid).maybeSingle();
      if (!data) return DEFAULT_SETTINGS;
      return {
        displayName: data.display_name ?? DEFAULT_SETTINGS.displayName,
        briefTimes: data.brief_times ?? DEFAULT_SETTINGS.briefTimes,
        pushEnabled: data.push_enabled ?? false,
        kakaoEnabled: data.kakao_enabled ?? false,
        trackedSectors: data.tracked_sectors ?? DEFAULT_SETTINGS.trackedSectors,
        watchlist: (await sb.from("watchlist").select("code").eq("user_id", uid).order("created_at")).data?.map((r) => r.code) ?? DEFAULT_WATCHLIST,
        onboarded: data.onboarded ?? false,
      };
    },
    async saveSettings(patch) {
      await ensureProfile();
      const { data: existing } = await sb.from("settings").select("user_id").eq("user_id", uid).maybeSingle();
      // 첫 저장이면 기본 관심 종목도 함께 넣는다. 안 그러면 설정 줄이 생기는 순간 관심 종목이 빈 목록이 된다.
      if (!existing && !patch.watchlist) patch = { ...patch, watchlist: DEFAULT_WATCHLIST };
      const merged = { ...(await this.getSettings()), ...patch };
      await sb.from("settings").upsert({
        user_id: uid,
        display_name: merged.displayName,
        brief_times: merged.briefTimes,
        push_enabled: merged.pushEnabled,
        kakao_enabled: merged.kakaoEnabled,
        tracked_sectors: merged.trackedSectors,
        onboarded: merged.onboarded,
        updated_at: new Date().toISOString(),
      });
      if (patch.watchlist) {
        await sb.from("watchlist").delete().eq("user_id", uid);
        if (patch.watchlist.length)
          await sb.from("watchlist").insert(patch.watchlist.map((code) => ({ user_id: uid, code })));
      }
      return merged;
    },
    async getDiary(date) {
      const { data } = await sb.from("diary_entries").select("entry_date, body").eq("user_id", uid).eq("entry_date", date).maybeSingle();
      return data ? { date: data.entry_date, body: data.body } : null;
    },
    async listDiary(limit = 30) {
      const { data } = await sb.from("diary_entries").select("entry_date, body").eq("user_id", uid).order("entry_date", { ascending: false }).limit(limit);
      return (data ?? []).map((d) => ({ date: d.entry_date, body: d.body }));
    },
    async saveDiary(entry) {
      await ensureProfile();
      if (!entry.body.trim()) {
        await sb.from("diary_entries").delete().eq("user_id", uid).eq("entry_date", entry.date);
        return;
      }
      await sb.from("diary_entries").upsert({ user_id: uid, entry_date: entry.date, body: entry.body }, { onConflict: "user_id,entry_date" });
    },
    async getGoal() {
      const { data: g } = await sb.from("goals").select("*").eq("user_id", uid).maybeSingle();
      if (!g) return null;
      const [{ data: deps }, { data: profs }] = await Promise.all([
        sb.from("deposits").select("month, amount").eq("user_id", uid),
        sb.from("profit_records").select("month, amount, record_date").eq("user_id", uid).order("record_date"),
      ]);
      const sumBy = (rows: { month: string; amount: number }[] | null) => {
        const m = new Map<string, number>();
        for (const r of rows ?? []) m.set(r.month.slice(0, 7), (m.get(r.month.slice(0, 7)) ?? 0) + Number(r.amount));
        return [...m.entries()].map(([month, amount]) => ({ month, amount })).sort((a, b) => a.month.localeCompare(b.month));
      };
      const last = profs?.at(-1);
      return {
        startedOn: g.started_on,
        initialPrincipal: Number(g.initial_principal),
        milestones: g.milestones,
        deposits: sumBy(deps),
        profits: sumBy(profs),
        todayProfit: last ? Number(last.amount) : undefined,
      };
    },
    async addDeposit(month, amount) {
      await ensureProfile();
      await ensureGoal();
      await sb.from("deposits").insert({ user_id: uid, month: `${month}-01`, amount });
    },
    async addProfit(month, amount) {
      await ensureProfile();
      await ensureGoal();
      await sb.from("profit_records").insert({ user_id: uid, month: `${month}-01`, amount, record_date: new Date().toISOString().slice(0, 10) });
    },
    async listRecords() {
      const { data } = await sb.from("calendar_records").select("*").eq("user_id", uid);
      return (data ?? []).map((r) => ({
        id: r.id,
        eventId: r.event_id,
        seriesKey: r.series_key,
        eventTitle: r.event_title,
        date: r.event_date,
        result: r.result ?? "",
        kospiPct: Number(r.kospi_pct),
        nasdaqPct: r.nasdaq_pct == null ? undefined : Number(r.nasdaq_pct),
        sectorMoves: r.sector_moves ?? [],
        stockMoves: r.stock_moves ?? [],
        memo: r.memo ?? "",
      }));
    },
    async saveRecord(r) {
      await ensureProfile();
      await sb.from("calendar_records").upsert(
        {
          user_id: uid,
          event_id: r.eventId,
          series_key: r.seriesKey,
          event_title: r.eventTitle,
          event_date: r.date,
          result: r.result,
          kospi_pct: r.kospiPct,
          nasdaq_pct: r.nasdaqPct ?? null,
          sector_moves: r.sectorMoves,
          stock_moves: r.stockMoves ?? [],
          memo: r.memo,
        },
        { onConflict: "user_id,event_id,event_date" },
      );
    },
    async listCustomEvents() {
      const { data } = await sb.from("calendar_events").select("*").eq("user_id", uid);
      return (data ?? []).map((e) => ({
        id: e.id,
        seriesKey: e.series_key,
        title: e.title,
        kind: e.kind,
        country: e.country,
        date: e.event_date,
        endDate: e.end_date ?? undefined,
        timeKst: e.time_kst ?? undefined,
        dateStatus: e.date_status,
        dateNote: e.date_note ?? undefined,
        sectors: e.sectors ?? [],
        why: e.why ?? "",
        prepare: e.prepare ?? undefined,
        sourceUrl: e.source_url ?? undefined,
        custom: true,
      }));
    },
    async addCustomEvent(e) {
      await ensureProfile();
      await sb.from("calendar_events").insert({
        id: e.id,
        user_id: uid,
        series_key: e.seriesKey,
        title: e.title,
        kind: e.kind,
        country: e.country,
        event_date: e.date,
        time_kst: e.timeKst ?? null,
        date_status: e.dateStatus,
        date_note: e.dateNote ?? null,
        sectors: e.sectors,
        why: e.why,
        prepare: e.prepare ?? null,
        source_url: e.sourceUrl ?? null,
      });
    },
    async saveBrief(b) {
      await ensureProfile();
      await sb.from("briefs").upsert({ user_id: uid, brief_date: b.date, slot: b.slot, headline: b.headline }, { onConflict: "user_id,brief_date,slot" });
    },
    async listPushSubs() {
      const { data } = await sb.from("push_subscriptions").select("endpoint, keys").eq("user_id", uid);
      return (data ?? []) as PushSub[];
    },
    async addPushSub(s) {
      await ensureProfile();
      await sb.from("push_subscriptions").upsert({ user_id: uid, endpoint: s.endpoint, keys: s.keys }, { onConflict: "endpoint" });
    },
    async removePushSub(endpoint) {
      await sb.from("push_subscriptions").delete().eq("endpoint", endpoint);
    },
    async getKakaoToken() {
      const { data } = await sb.from("kakao_tokens").select("*").eq("user_id", uid).maybeSingle();
      return data ? { accessToken: data.access_token, refreshToken: data.refresh_token, expiresAt: Number(data.expires_at) } : null;
    },
    async saveKakaoToken(t) {
      await ensureProfile();
      if (!t) {
        await sb.from("kakao_tokens").delete().eq("user_id", uid);
        return;
      }
      await sb.from("kakao_tokens").upsert({ user_id: uid, access_token: t.accessToken, refresh_token: t.refreshToken, expires_at: t.expiresAt });
    },
    async getApiToken(provider) {
      const { data } = await sb.from("api_tokens").select("token, expires_at").eq("provider", provider).maybeSingle();
      return data ? { token: data.token, expiresAt: Number(data.expires_at) } : null;
    },
    async saveApiToken(provider, token, expiresAt) {
      await sb.from("api_tokens").upsert({ provider, token, expires_at: expiresAt });
    },
  };

  async function ensureGoal() {
    await sb.from("goals").upsert(
      { user_id: uid, started_on: SAMPLE_GOAL.startedOn, initial_principal: SAMPLE_GOAL.initialPrincipal, milestones: SAMPLE_GOAL.milestones },
      { onConflict: "user_id", ignoreDuplicates: true },
    );
  }
}

let cached: Store | null = null;

export function getStore(): Store {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  cached = url && key ? supabaseStore(createClient(url, key, { auth: { persistSession: false } })) : localStore;
  return cached;
}
