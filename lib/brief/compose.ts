import "server-only";
import { allEvents, allRecords, eventsOn, lastYearRecords, recordsForSeries, sectorNames, upcoming } from "../calendar";
import { getMarketSnapshot, getPhaseInputs } from "../data";
import { SAMPLE_GOAL, SAMPLE_NEWS, SECTORS } from "../sample-data";
import { getStore } from "../store";
import { addDays, diffDays, relativeDay, todayKst } from "../time";
import type { CalendarEvent, CalendarRecord, GoalState, MarketSnapshot, NewsItem, Phase, Settings } from "../types";
import { estimatePhase, goalView, marketWeather, pickNews, sectorFavor, type GoalView, type Weather } from "./rules";
import { summarize } from "./summarizer";
import { josa, manwon, signedPct, signedPp } from "./text";

/**
 * 규칙 기반 브리핑 조립기.
 * 지표(빅스·달러·환율) + 지수 대비 섹터 성과 + 다가오는 일정 + 작년 같은 시기 기록을 엮어
 * "오늘의 한 줄"과 근거를 만든다. 원인을 단정하지 않도록 "~수 있어요/~편이에요" 로 쓴다.
 */

export interface Headline {
  pre: string;
  mark: string;
  post: string;
}
export const headlineText = (h: Headline) => `${h.pre}${h.mark}${h.post}`;

export interface SectorRow {
  id: string;
  name: string;
  relPct: number;
  changePct: number;
  favorable: boolean;
  note: string;
}

export interface TimelineItem {
  event: CalendarEvent;
  when: string;
  isToday: boolean;
  line: string;
}

export interface CheckItem {
  text: string;
  sectorId?: string;
  expect?: "up" | "down";
}

interface Base {
  today: string;
  snap: MarketSnapshot;
  settings: Settings;
  phase: Phase;
  phaseReason: string;
  weather: Weather;
  sectors: SectorRow[];
  goal: GoalView;
  goalIsSample: boolean;
  events: CalendarEvent[];
  records: CalendarRecord[];
}

async function loadBase(): Promise<Base> {
  const store = getStore();
  const today = todayKst();
  const settings = await store.getSettings();
  const [snap, phaseIn, events, records, savedGoal] = await Promise.all([
    getMarketSnapshot("1d", settings.watchlist),
    getPhaseInputs(),
    allEvents(),
    allRecords(),
    store.getGoal(),
  ]);
  const { phase, reason } = estimatePhase(phaseIn);
  const month = Number(today.slice(5, 7));
  const sectors: SectorRow[] = settings.trackedSectors
    .map((id) => {
      const def = SECTORS.find((s) => s.id === id);
      const perf = snap.sectors.find((s) => s.id === id);
      if (!def) return null;
      const f = sectorFavor(def, phase, month);
      return { id, name: def.name, relPct: perf?.relPct ?? 0, changePct: perf?.changePct ?? 0, favorable: f.favorable, note: f.note };
    })
    .filter((x): x is SectorRow => x !== null);
  const goalState: GoalState = savedGoal ?? SAMPLE_GOAL;
  return {
    today,
    snap,
    settings,
    phase,
    phaseReason: reason,
    weather: marketWeather(snap.vix.value),
    sectors,
    goal: goalView(goalState, today.slice(0, 7)),
    goalIsSample: !savedGoal,
    events,
    records,
  };
}

function timeline(events: CalendarEvent[], today: string): TimelineItem[] {
  return events.map((e) => ({
    event: e,
    when: `${relativeDay(e.date, today)}${e.timeKst ? ` · ${e.timeKst}` : e.dateStatus === "unconfirmed" ? " · 날짜 확인 필요" : ""}`,
    isToday: e.date <= today && (e.endDate ?? e.date) >= today,
    line: e.sectors.length ? `${sectorNames(e.sectors).join("·")}에 영향 · ${firstSentence(e.why)}` : firstSentence(e.why),
  }));
}

const firstSentence = (s: string) => s.split(/(?<=요\.)\s/)[0];

function keyEvent(events: CalendarEvent[], today: string): CalendarEvent | undefined {
  const next = upcoming(events, today, 7, 1);
  return next.find((e) => e.kind !== "market") ?? next[0];
}

function weatherLead(w: Weather, vix: number) {
  if (w.kind === "clear") return `빅스 ${vix.toFixed(1)}로 시장 날씨는 맑지만, `;
  if (w.kind === "cloudy") return `빅스 ${vix.toFixed(1)}로 구름이 낀 가운데, `;
  return `빅스 ${vix.toFixed(1)}로 공포가 큰 날이라, `;
}

function strongestWeakest(sectors: SectorRow[]) {
  const sorted = [...sectors].sort((a, b) => b.relPct - a.relPct);
  return { strong: sorted.filter((s) => s.relPct > 0).slice(0, 2), weak: sorted.filter((s) => s.relPct < 0).reverse().slice(0, 2) };
}

function dollarText(snap: MarketSnapshot) {
  const d = snap.dollarIndex.changePct;
  return d > 0.05 ? "강세" : d < -0.05 ? "약세" : "보합";
}

// ───────────────────────── 07:30 아침 노트 ─────────────────────────

export interface MorningBrief extends Base {
  headline: Headline;
  reasons: string;
  usNote: string;
  dollarLabel: string;
  fxLabel: string;
  week: TimelineItem[];
  lastYear: { title: string; text: string; isSample: boolean } | null;
  checklist: CheckItem[];
  news: NewsItem[];
  aiSummary: string | null;
}

export async function composeMorning(): Promise<MorningBrief> {
  const b = await loadBase();
  const { snap, today, weather, sectors } = b;
  const weekEvents = upcoming(b.events, today, 7, 2).slice(0, 3);
  const key = keyEvent(b.events, today);
  const { strong, weak } = strongestWeakest(sectors);

  // 오늘의 한 줄
  let headline: Headline;
  if (key && key.kind !== "market" && diffDays(today, key.date) <= 7) {
    const when = relativeDay(key.date, today);
    const target = key.sectors.length ? sectorNames(key.sectors.slice(0, 2)).join("·") : "시장";
    headline = {
      pre: weatherLead(weather, snap.vix.value),
      mark: `${when} ${key.title}${josa(key.title, "을", "를")} 앞두고`,
      post: ` ${target}${josa(target, "은", "는")} 눈치 보기가 나올 수 있어요.`,
    };
  } else if (key && key.kind === "market" && diffDays(today, key.date) <= 7) {
    headline = {
      pre: weatherLead(weather, snap.vix.value),
      mark: `${key.title.split(" · ")[0]} 휴장을 앞두고`,
      post: " 거래가 줄어 작은 매매에도 지수가 흔들릴 수 있어요.",
    };
  } else if (strong[0]) {
    headline = { pre: weatherLead(weather, snap.vix.value), mark: `어제 강했던 ${strong[0].name.split("(")[0]}`, post: "가 오늘도 버틸지가 관건이에요." };
  } else {
    headline = { pre: weatherLead(weather, snap.vix.value), mark: "큰 일정이 없는 날", post: "이라 섹터별 흐름을 차분히 보면 돼요." };
  }

  // 근거
  const ly = lastYearRecords(b.records, today);
  const keyRecord = key ? recordsForSeries(b.records, key.seriesKey)[0] : undefined;
  const reasonParts = [
    key
      ? key.kind === "market"
        ? `${relativeDay(key.date, today)}(${Number(key.date.slice(5, 7))}/${Number(key.date.slice(8))})는 ${firstSentence(key.why)}`
        : `${key.title}${josa(key.title, "은", "는")} ${firstSentence(key.why)}`
      : null,
    `빅스는 ${snap.vix.value.toFixed(1)}(${weather.label}), 달러는 ${dollarText(snap)}${snap.usdkrw.change > 0 ? `이고 원달러는 ${snap.usdkrw.change.toFixed(1)}원 올랐어요.` : `이고 원달러는 ${Math.abs(snap.usdkrw.change).toFixed(1)}원 내렸어요.`}`,
    keyRecord ? `지난번 같은 일정 때는 ${firstSentence(keyRecord.memo)}` : ly[0] ? `작년 이맘때는 ${firstSentence(ly[0].memo)}` : null,
  ].filter(Boolean);

  // 간밤 미국장
  const techGap = snap.nasdaq.changePct - snap.sp500.changePct;
  const macroSoon = upcoming(b.events, today, 7, 0).find((e) => ["us-cpi", "fomc", "us-nfp", "us-ppi"].includes(e.seriesKey));
  const usNote =
    techGap < -0.3
      ? `기술주 중심의 나스닥이 S&P 500보다 ${Math.abs(techGap).toFixed(1)}%p 더 약했어요.${macroSoon ? ` ${macroSoon.title} 발표를 앞두고 금리에 민감한 기술주가 쉬어 갔을 수 있어요.` : ""}`
      : techGap > 0.3
        ? `기술주가 시장을 끌어올렸어요. 나스닥이 S&P 500보다 ${techGap.toFixed(1)}%p 강했어요.`
        : `나스닥과 S&P 500이 비슷하게 움직였어요. 특정 업종보다 시장 전체 분위기가 지수를 움직였어요.`;

  // 작년 이맘때 메모: 다가오는 일정과 같은 종류의 지난 기록 우선
  const memoRec = keyRecord ?? ly[0];
  const lastYear = memoRec
    ? {
        title: memoRec.eventTitle,
        text: `${memoRec.date.slice(0, 4)}년 ${Number(memoRec.date.slice(5, 7))}월 ${memoRec.eventTitle}: ${memoRec.result}. 코스피 ${signedPct(memoRec.kospiPct, 1)}${memoRec.sectorMoves[0] ? `, ${sectorNames([memoRec.sectorMoves[0].sectorId])[0]} 코스피 대비 ${signedPp(memoRec.sectorMoves[0].relPct)}` : ""}. ${memoRec.memo}`,
        isSample: Boolean(memoRec.isSample),
      }
    : null;

  // 개장 전 체크
  const usTechDown = snap.nasdaq.changePct < 0;
  const focus = sectors.find((s) => s.favorable && s.relPct >= 0) ?? strong[0] ?? sectors[0];
  const checklist: CheckItem[] = [
    {
      text: `간밤 나스닥 ${signedPct(snap.nasdaq.changePct)} → 한국 반도체·AI 출발이 ${usTechDown ? "약할" : "강할"} 수 있어요`,
      sectorId: "semi",
      expect: usTechDown ? "down" : "up",
    },
    focus ? { text: `오늘 볼 섹터: ${focus.name} — ${focus.note}`, sectorId: focus.id, expect: "up" } : { text: "오늘 볼 섹터를 정해 보세요" },
    {
      text:
        snap.usdkrw.value >= 1450
          ? `조심할 점: 원달러 ${Math.round(snap.usdkrw.value).toLocaleString("ko-KR")}원, 1,450원 위에선 외국인 매도가 늘 수 있어요`
          : key
            ? `조심할 점: ${relativeDay(key.date, today)} ${key.title} 전후 변동성`
            : "조심할 점: 거래량이 적은 날은 작은 매매에도 흔들려요",
    },
  ];

  const weekIds = upcoming(b.events, today, 7, 0).map((e) => e.id);
  const news = pickNews(SAMPLE_NEWS, b.settings.trackedSectors, b.settings.watchlist, weekIds);

  const brief: MorningBrief = {
    ...b,
    headline,
    reasons: reasonParts.join(" "),
    usNote,
    dollarLabel: `${dollarText(snap)} · 강하면 한국 주식엔 부담`,
    fxLabel: `전일 대비 ${snap.usdkrw.change >= 0 ? "+" : "−"}${Math.abs(snap.usdkrw.change).toFixed(1)}원`,
    week: timeline(weekEvents, today),
    lastYear,
    checklist,
    news,
    aiSummary: null,
  };
  brief.aiSummary = await summarize({ slot: "0730", headline: headlineText(headline), reasons: brief.reasons });
  return brief;
}

// ───────────────────────── 09:10 · 12:00 핵심 브리핑 ─────────────────────────

export interface QuickBrief extends Base {
  slot: "0910" | "1200";
  headline: Headline;
  strong: SectorRow[];
  weak: SectorRow[];
  why: string;
  morningCheck: CheckItem;
  sinceMorning: string;
  mover: MarketSnapshot["stocks"][number] | null;
  nextLabel: string;
  nextLine: string;
}

export async function composeQuick(slot: "0910" | "1200"): Promise<QuickBrief> {
  const b = await loadBase();
  // 샘플일 때만: 09:10은 장 초반이라 움직임을 작게 보여 준다
  if (!b.snap.quotesLive && slot === "0910") {
    const f = 0.6;
    b.snap.kospi = { ...b.snap.kospi, changePct: Math.round(b.snap.kospi.changePct * f * 100) / 100 };
    b.snap.kosdaq = { ...b.snap.kosdaq, changePct: Math.round(b.snap.kosdaq.changePct * f * 100) / 100 };
    b.sectors = b.sectors.map((s) => ({ ...s, relPct: Math.round(s.relPct * f * 10) / 10 }));
  }
  const { strong, weak } = strongestWeakest(b.sectors);
  const k = b.snap.kospi.changePct;
  const mood = k > 0.3 ? "오름세" : k < -0.3 ? "내림세" : "보합권";
  const lead = slot === "0910" ? "개장 직후" : "오전장";
  const headline: Headline = {
    pre: `${lead} 코스피는 ${mood}(${signedPct(k)})이고, `,
    mark: `${strong[0]?.name.split("(")[0] ?? "강한 섹터 없이"}${strong[0] ? " 강세" : ""} · ${weak[0]?.name.split("(")[0] ?? "약한 섹터 없음"}${weak[0] ? " 약세" : ""}`,
    post: "예요.",
  };
  const techDown = b.snap.nasdaq.changePct < 0;
  const weakReason = (s: SectorRow) =>
    ["ai", "semi"].includes(s.id) && techDown ? "간밤 미국 기술주 약세의 영향을 받고 있을 수 있어요" : "외국인 매도나 차익 실현이 몰렸을 수 있어요";
  const strongReason = (s: SectorRow) =>
    s.favorable ? `지금 국면이나 계절에 유리한 편이라 매수가 들어오는 것 같아요` : `개별 호재(수주·실적 같은 소식)가 있었을 수 있어요`;
  const why =
    strong[0] && weak[0]
      ? `${strong[0].name.split("(")[0]}${josa(strong[0].name.split("(")[0], "은", "는")} ${strongReason(strong[0])}. ${weak[0].name.split("(")[0]}${josa(weak[0].name.split("(")[0], "은", "는")} ${weakReason(weak[0])}.`
      : "섹터 간 차이가 크지 않아요. 시장 전체 흐름을 따라가는 중이에요.";

  // 아침 체크 포인트 다시 보기 (첫 번째 항목)
  const semi = b.sectors.find((s) => s.id === "semi");
  const expectDown = b.snap.nasdaq.changePct < 0;
  const morningCheck: CheckItem = {
    text: `간밤 나스닥 ${signedPct(b.snap.nasdaq.changePct)} → 한국 반도체 출발이 ${expectDown ? "약할" : "강할"} 수 있어요`,
    sectorId: "semi",
    expect: expectDown ? "down" : "up",
  };
  const matched = semi ? (expectDown ? semi.relPct < 0 : semi.relPct > 0) : false;
  const sinceMorning = semi
    ? `반도체가 코스피 대비 ${signedPp(semi.relPct)}로 ${matched ? "예상대로 흘러가고 있어요" : "예상과 다르게 움직이고 있어요"}.`
    : "추적 섹터에 반도체가 없어서 비교할 수 없어요.";

  const watch = b.snap.stocks.filter((s) => b.settings.watchlist.includes(s.code));
  const mover = [...watch].sort((a, c) => Math.abs(c.relPct) - Math.abs(a.relPct))[0] ?? null;

  const todayLeft = eventsOn(b.events, b.today).filter((e) => e.kind !== "market");
  const tonight = upcoming(b.events, b.today, 1, 0).filter((e) => e.kind !== "market");
  const nextEv = todayLeft[0] ?? tonight[0];
  return {
    ...b,
    slot,
    headline,
    strong,
    weak,
    why,
    morningCheck,
    sinceMorning,
    mover,
    nextLabel: slot === "0910" ? "장중에 볼 것" : "오후에 볼 것",
    nextLine: nextEv
      ? `${relativeDay(nextEv.date, b.today)}${nextEv.timeKst ? ` ${nextEv.timeKst}` : ""} ${nextEv.title} — ${sectorNames(nextEv.sectors).join("·") || "시장 전체"}에 영향이 있을 수 있어요.`
      : `오늘은 남은 큰 일정이 없어요. ${weak[0] ? `${weak[0].name}가 오후에 낙폭을 줄이는지 보세요.` : "마감까지 외국인 수급을 보세요."}`,
  };
}

// ───────────────────────── 17:00 장마감 회고 ─────────────────────────

export interface ClosingBrief extends Base {
  headline: Headline;
  reasons: string;
  grades: { check: CheckItem; ok: boolean; actual: string }[];
  todayEvents: CalendarEvent[];
  memo: { title: string; result: string; reaction: string } | null;
  nextRecordEvent: CalendarEvent | null;
  tomorrow: TimelineItem[];
  diary: string;
  maxAbsRel: number;
}

export async function composeClosing(): Promise<ClosingBrief> {
  const b = await loadBase();
  const morning = await composeMorningChecks(b);
  const { strong, weak } = strongestWeakest(b.sectors);
  const k = b.snap.kospi.changePct;
  const close = k > 0.3 ? "올라" : k < -0.3 ? "내려" : "보합으로";
  const headline: Headline = {
    pre: `코스피는 ${Math.abs(k) > 0.3 ? `${Math.abs(k).toFixed(2)}%` : signedPct(k)} ${close} 마감했고, `,
    mark: strong[0] ? `${strong[0].name.split("(")[0]}${weak[0] ? `${josa(strong[0].name.split("(")[0], "이", "가")} 버티고 ${weak[0].name.split("(")[0]}${josa(weak[0].name.split("(")[0], "이", "가")} 끌어내렸어요` : `${josa(strong[0].name.split("(")[0], "이", "가")} 강했어요`}` : "섹터별 차이는 크지 않았어요",
    post: ".",
  };
  const fb = b.snap.foreignNetBuy;
  const reasons = [
    fb != null ? `외국인은 ${fb >= 0 ? "순매수" : "순매도"} ${Math.abs(fb).toLocaleString("ko-KR")}억 원이었어요.` : null,
    `원달러 환율은 ${Math.abs(b.snap.usdkrw.change).toFixed(1)}원 ${b.snap.usdkrw.change >= 0 ? "올라 외국인 매도에 영향을 줬을 수 있어요" : "내려 외국인 수급에 우호적이었어요"}.`,
    strong[0] ? `${strong[0].name}${josa(strong[0].name, "은", "는")} 코스피보다 ${strong[0].relPct.toFixed(1)}%p 강했어요.` : null,
  ]
    .filter(Boolean)
    .join(" ");

  const grades = morning.slice(0, 2).map((check) => {
    const s = b.sectors.find((x) => x.id === check.sectorId);
    if (!s || !check.expect) return { check, ok: false, actual: "비교할 데이터가 없어요." };
    const ok = check.expect === "down" ? s.relPct < 0 : s.relPct > 0;
    return {
      check,
      ok,
      actual: `${s.name} 코스피 대비 ${signedPp(s.relPct)}.${ok ? "" : check.expect === "down" ? " 미국 영향보다 국내 수급이 더 컸어요." : " 기대만큼 힘이 붙지 않았어요."}`,
    };
  });

  const todayEvents = eventsOn(b.events, b.today).filter((e) => e.kind !== "market");
  const ev = todayEvents[0];
  const memo = ev
    ? {
        title: ev.title,
        result: "발표 결과를 직접 적어 주세요 (자동 수집 전)",
        reaction: `코스피 ${signedPct(k)}${ev.sectors[0] ? `, ${sectorNames([ev.sectors[0]])[0]} 코스피 대비 ${signedPp(b.sectors.find((s) => s.id === ev.sectors[0])?.relPct ?? 0)}` : ""}`,
      }
    : null;
  const nextRecordEvent = upcoming(b.events, addDays(b.today, 1), 30, 1).find((e) => e.kind !== "market") ?? null;

  const tonightTomorrow = b.events.filter(
    (e) => e.kind !== "market" && ((e.date === b.today && (e.timeKst ?? "00:00") >= "17:00") || e.date === addDays(b.today, 1)),
  );
  const tomorrow = timeline(tonightTomorrow.length ? tonightTomorrow.slice(0, 2) : upcoming(b.events, addDays(b.today, 1), 7, 2).slice(0, 2), b.today);
  const diary = (await getStore().getDiary(b.today))?.body ?? "";
  const maxAbsRel = Math.max(1, ...b.sectors.map((s) => Math.abs(s.relPct)));
  return { ...b, headline, reasons, grades, todayEvents, memo, nextRecordEvent, tomorrow, diary, maxAbsRel };
}

/** 아침 노트의 체크 항목을 같은 규칙으로 다시 만든다 (회고 채점용) */
async function composeMorningChecks(b: Base): Promise<CheckItem[]> {
  const usTechDown = b.snap.nasdaq.changePct < 0;
  const strong = [...b.sectors].sort((a, c) => c.relPct - a.relPct);
  const focus = b.sectors.find((s) => s.favorable) ?? strong[0];
  return [
    { text: `간밤 나스닥 ${signedPct(b.snap.nasdaq.changePct)} → 반도체 출발이 ${usTechDown ? "약할" : "강할"} 수 있다`, sectorId: "semi", expect: usTechDown ? "down" : "up" },
    { text: `${focus.name}${josa(focus.name, "이", "가")} 국면상 유리하다`, sectorId: focus.id, expect: "up" },
  ];
}

// ───────────────────────── 알림용 요약 ─────────────────────────

export async function briefSummary(slot: "0730" | "0910" | "1200" | "1700"): Promise<{ title: string; body: string; url: string }> {
  if (slot === "0730") {
    const m = await composeMorning();
    return { title: "07:30 아침 노트", body: headlineText(m.headline), url: "/note" };
  }
  if (slot === "1700") {
    const c = await composeClosing();
    return { title: "17:00 장마감 회고", body: headlineText(c.headline), url: "/note/closing" };
  }
  const q = await composeQuick(slot);
  return { title: `${slot.slice(0, 2)}:${slot.slice(2)} 핵심 브리핑`, body: headlineText(q.headline), url: `/note/quick?slot=${slot}` };
}

export { manwon };
