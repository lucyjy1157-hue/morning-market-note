import "server-only";
import { getStore } from "../store";

/**
 * 한국투자증권 KIS Open API 어댑터.
 * - 접근 토큰은 24시간 유효 → 저장소(api_tokens)와 메모리에 캐시해 재사용. 발급은 1분에 1번만 가능.
 * - 초당 호출 제한(실전 20건/초, 모의 2건/초)에 걸리지 않도록 모든 호출을 한 줄로 세우고 간격을 둔다.
 * 참고: https://apiportal.koreainvestment.com
 */

const ENV = process.env.KIS_ENV === "mock" ? "mock" : "real";
const BASE = ENV === "mock" ? "https://openapivts.koreainvestment.com:29443" : "https://openapi.koreainvestment.com:9443";
const MIN_INTERVAL = Number(process.env.KIS_MIN_INTERVAL_MS) || (ENV === "mock" ? 600 : 120);

export function kisConfigured() {
  return Boolean(process.env.KIS_APP_KEY && process.env.KIS_APP_SECRET);
}

// ── 호출 간격 제한 ──
let queue: Promise<unknown> = Promise.resolve();
let lastCall = 0;
function throttle<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCall + MIN_INTERVAL - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  queue = run.catch(() => undefined);
  return run;
}

// ── 접근 토큰 캐시 ──
let memToken: { token: string; expiresAt: number } | null = null;
let issuing: Promise<string> | null = null;

async function getToken(): Promise<string> {
  const now = Date.now();
  const margin = 10 * 60 * 1000;
  if (memToken && memToken.expiresAt - margin > now) return memToken.token;
  const saved = await getStore().getApiToken(`kis-${ENV}`);
  if (saved && saved.expiresAt - margin > now) {
    memToken = saved;
    return saved.token;
  }
  if (issuing) return issuing;
  issuing = (async () => {
    const res = await fetch(`${BASE}/oauth2/tokenP`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ grant_type: "client_credentials", appkey: process.env.KIS_APP_KEY, appsecret: process.env.KIS_APP_SECRET }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`KIS 토큰 발급 실패 (${res.status})`);
    const json = (await res.json()) as { access_token: string; expires_in?: number };
    const expiresAt = Date.now() + (json.expires_in ?? 86_400) * 1000;
    memToken = { token: json.access_token, expiresAt };
    await getStore().saveApiToken(`kis-${ENV}`, json.access_token, expiresAt);
    return json.access_token;
  })().finally(() => {
    issuing = null;
  });
  return issuing;
}

// ── 짧은 응답 캐시 (같은 화면을 여러 번 열 때 호출 절약) ──
const cache = new Map<string, { at: number; data: unknown }>();
const TTL = 60_000;

async function get<T>(path: string, trId: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams(params).toString();
  const key = `${trId}?${qs}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data as T;
  const token = await getToken();
  const data = await throttle(async () => {
    const res = await fetch(`${BASE}${path}?${qs}`, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        authorization: `Bearer ${token}`,
        appkey: process.env.KIS_APP_KEY!,
        appsecret: process.env.KIS_APP_SECRET!,
        tr_id: trId,
        custtype: "P",
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`KIS ${trId} 실패 (${res.status})`);
    const json = (await res.json()) as { rt_cd: string; msg1?: string } & T;
    if (json.rt_cd !== "0") throw new Error(`KIS ${trId}: ${json.msg1 ?? "오류"}`);
    return json as T;
  });
  cache.set(key, { at: Date.now(), data });
  return data;
}

const num = (s: string | undefined) => (s == null || s === "" ? NaN : Number(s));
const yyyymmdd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");

// ───────────── 국내 ─────────────

/** 국내 업종 지수 (0001 코스피, 1001 코스닥) */
export async function kisDomesticIndex(code: "0001" | "1001") {
  const json = await get<{ output: { bstp_nmix_prpr: string; bstp_nmix_prdy_ctrt: string; bstp_nmix_prdy_vrss: string } }>(
    "/uapi/domestic-stock/v1/quotations/inquire-index-price",
    "FHPUP02100000",
    { FID_COND_MRKT_DIV_CODE: "U", FID_INPUT_ISCD: code },
  );
  return { value: num(json.output.bstp_nmix_prpr), changePct: num(json.output.bstp_nmix_prdy_ctrt), change: num(json.output.bstp_nmix_prdy_vrss) };
}

/** 국내 업종 지수 일별 종가 (오래된 것 → 최신) */
export async function kisDomesticIndexDaily(code: "0001" | "1001", days: number) {
  const end = new Date();
  const start = new Date(end.getTime() - days * 1.6 * 86_400_000);
  const json = await get<{ output2: { stck_bsop_date: string; bstp_nmix_prpr: string }[] }>(
    "/uapi/domestic-stock/v1/quotations/inquire-daily-indexchartprice",
    "FHKUP03500100",
    { FID_COND_MRKT_DIV_CODE: "U", FID_INPUT_ISCD: code, FID_INPUT_DATE_1: yyyymmdd(start), FID_INPUT_DATE_2: yyyymmdd(end), FID_PERIOD_DIV_CODE: "D" },
  );
  return json.output2.map((r) => num(r.bstp_nmix_prpr)).filter(Number.isFinite).reverse().slice(-days - 1);
}

/** 국내 주식 현재가 */
export async function kisDomesticPrice(code: string) {
  const json = await get<{ output: { stck_prpr: string; prdy_ctrt: string; frgn_ntby_qty?: string } }>(
    "/uapi/domestic-stock/v1/quotations/inquire-price",
    "FHKST01010100",
    { FID_COND_MRKT_DIV_CODE: "J", FID_INPUT_ISCD: code },
  );
  return { price: num(json.output.stck_prpr), changePct: num(json.output.prdy_ctrt) };
}

/** 국내 주식 일별 종가 (오래된 것 → 최신) */
export async function kisDomesticDaily(code: string, days: number) {
  const end = new Date();
  const start = new Date(end.getTime() - days * 1.6 * 86_400_000);
  const json = await get<{ output2: { stck_clpr: string }[] }>(
    "/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",
    "FHKST03010100",
    { FID_COND_MRKT_DIV_CODE: "J", FID_INPUT_ISCD: code, FID_INPUT_DATE_1: yyyymmdd(start), FID_INPUT_DATE_2: yyyymmdd(end), FID_PERIOD_DIV_CODE: "D", FID_ORG_ADJ_PRC: "0" },
  );
  return json.output2.map((r) => num(r.stck_clpr)).filter(Number.isFinite).reverse().slice(-days - 1);
}

/** 국내 휴장일 조회. 개장일이면 true */
export async function kisIsKrxOpen(date: string): Promise<boolean | null> {
  try {
    const json = await get<{ output: { bass_dt: string; opnd_yn: string }[] }>(
      "/uapi/domestic-stock/v1/quotations/chk-holiday",
      "CTCA0903R",
      { BASS_DT: date.replace(/-/g, ""), CTX_AREA_NK: "", CTX_AREA_FK: "" },
    );
    const row = json.output.find((r) => r.bass_dt === date.replace(/-/g, ""));
    return row ? row.opnd_yn === "Y" : null;
  } catch {
    return null;
  }
}

// ───────────── 해외 ─────────────

/** 해외 주식 현재가. excd: NAS, NYS, AMS */
export async function kisOverseasPrice(symbol: string, excd: string) {
  const json = await get<{ output: { last: string; rate: string } }>("/uapi/overseas-price/v1/quotations/price", "HHDFS00000300", {
    AUTH: "",
    EXCD: excd,
    SYMB: symbol,
  });
  return { price: num(json.output.last), changePct: num(json.output.rate) };
}

/**
 * 해외 지수·환율 일별 (오래된 것 → 최신).
 * 지수: marketDiv "N", 코드 COMP(나스닥 종합) · SPX(S&P 500)
 * 환율: marketDiv "X", 코드 FX@KRW(원달러)
 */
export async function kisOverseasDaily(marketDiv: "N" | "X", code: string, days: number) {
  const end = new Date();
  const start = new Date(end.getTime() - Math.max(days, 2) * 1.6 * 86_400_000);
  const json = await get<{ output1: { ovrs_nmix_prpr: string; prdy_ctrt: string; ovrs_nmix_prdy_vrss: string }; output2: { ovrs_nmix_prpr: string }[] }>(
    "/uapi/overseas-price/v1/quotations/inquire-daily-chartprice",
    "FHKST03030100",
    { FID_COND_MRKT_DIV_CODE: marketDiv, FID_INPUT_ISCD: code, FID_INPUT_DATE_1: yyyymmdd(start), FID_INPUT_DATE_2: yyyymmdd(end), FID_PERIOD_DIV_CODE: "D" },
  );
  return {
    value: num(json.output1.ovrs_nmix_prpr),
    changePct: num(json.output1.prdy_ctrt),
    change: num(json.output1.ovrs_nmix_prdy_vrss),
    closes: json.output2.map((r) => num(r.ovrs_nmix_prpr)).filter(Number.isFinite).reverse().slice(-days - 1),
  };
}

/** 해외 주식 일별 종가 (오래된 것 → 최신) */
export async function kisOverseasStockDaily(symbol: string, excd: string, days: number) {
  const json = await get<{ output2: { clos: string }[] }>("/uapi/overseas-price/v1/quotations/dailyprice", "HHDFS76240000", {
    AUTH: "",
    EXCD: excd,
    SYMB: symbol,
    GUBN: "0",
    BYMD: "",
    MODP: "1",
  });
  return json.output2.map((r) => num(r.clos)).filter(Number.isFinite).reverse().slice(-days - 1);
}
