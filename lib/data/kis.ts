import "server-only";
import { unstable_cache } from "next/cache";
import { getStore } from "../store";

/**
 * 한국투자증권 KIS Open API 어댑터.
 * - 접근 토큰은 24시간 유효 → 저장소(api_tokens)와 메모리에 캐시해 재사용. 발급은 1분에 1번만 가능.
 * - 초당 호출 한도는 계정마다 다르다(새로 신청한 계정은 훨씬 낮음). 시작 간격을 띄우고, 한도 초과(EGW00201)를 받으면
 *   간격을 스스로 넓혀 다시 시도한다.
 * 참고: https://apiportal.koreainvestment.com
 */

const ENV = process.env.KIS_ENV === "mock" ? "mock" : "real";
const BASE = ENV === "mock" ? "https://openapivts.koreainvestment.com:29443" : "https://openapi.koreainvestment.com:9443";
const MIN_INTERVAL = Number(process.env.KIS_MIN_INTERVAL_MS) || (ENV === "mock" ? 600 : 120);

export function kisConfigured() {
  return Boolean(process.env.KIS_APP_KEY && process.env.KIS_APP_SECRET);
}

// ── 호출 간격 제한 ──
const SLOW_INTERVAL = 450;
const MAX_TRIES = 6;
let interval = MIN_INTERVAL;
let lastCall = 0;
let queue: Promise<unknown> = Promise.resolve();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pause = () => sleep(Math.max(0, lastCall + interval - Date.now()));

/** 한 번에 하나씩. 한도 초과로 다시 시도하는 동안 뒤 호출이 끼어들지 않아 거절이 거절을 부르지 않는다. */
function inLine<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn);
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

// ── 짧은 응답 캐시 (같은 화면을 여러 번 열 때 호출 절약, 동시에 같은 요청이면 하나로 합침) ──
const cache = new Map<string, { at: number; data: Promise<unknown> }>();
const TTL = 60_000;

function get<T>(path: string, trId: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams(params).toString();
  const key = `${trId}?${qs}`;
  const now = Date.now();
  for (const [k, v] of cache) if (now - v.at >= TTL) cache.delete(k);
  const hit = cache.get(key);
  if (hit) return hit.data as Promise<T>;
  const data = request<T>(`${BASE}${path}?${qs}`, trId);
  cache.set(key, { at: now, data });
  data.catch(() => cache.delete(key));
  return data;
}

async function request<T>(url: string, trId: string): Promise<T> {
  const token = await getToken();
  return inLine(async () => {
    for (let tries = 1; ; tries++) {
      await pause();
      lastCall = Date.now();
      const res = await fetch(url, {
        headers: {
          "content-type": "application/json; charset=utf-8",
          authorization: `Bearer ${token}`,
          appkey: process.env.KIS_APP_KEY!,
          appsecret: process.env.KIS_APP_SECRET!,
          tr_id: trId,
          custtype: "P",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      const json = (await res.json().catch(() => null)) as ({ rt_cd: string; msg_cd?: string; msg1?: string } & T) | null;
      if (json?.rt_cd === "0") return json;
      if (json?.msg_cd === "EGW00201" && tries < MAX_TRIES) {
        interval = Math.max(interval, SLOW_INTERVAL);
        continue;
      }
      throw new Error(`KIS ${trId} 실패 (${res.status}) ${json?.msg1 ?? ""}`.trim());
    }
  });
}

const num = (s: string | undefined) => (s == null || s === "" ? NaN : Number(s));
/** 비어 있거나 0인 시세는 실제 값이 아니므로 실패로 본다 */
const price = (s: string | undefined, what: string) => {
  const n = num(s);
  if (!(n > 0)) throw new Error(`KIS ${what} 값이 비어 있어요`);
  return n;
};
/** 지난 종가는 거의 바뀌지 않으니 한 시간 단위로 서버끼리 나눠 쓴다 */
const hourly = (name: string, args: string[], fn: () => Promise<number[]>) =>
  unstable_cache(fn, ["kis-closes", ENV, name, ...args, new Date().toISOString().slice(0, 13)], { revalidate: 7200 })();
const yyyymmdd = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");

// ───────────── 국내 ─────────────

/** 국내 업종 지수 (0001 코스피, 1001 코스닥) */
export async function kisDomesticIndex(code: "0001" | "1001") {
  const json = await get<{ output: { bstp_nmix_prpr: string; bstp_nmix_prdy_ctrt: string; bstp_nmix_prdy_vrss: string } }>(
    "/uapi/domestic-stock/v1/quotations/inquire-index-price",
    "FHPUP02100000",
    { FID_COND_MRKT_DIV_CODE: "U", FID_INPUT_ISCD: code },
  );
  return { value: price(json.output.bstp_nmix_prpr, code), changePct: num(json.output.bstp_nmix_prdy_ctrt), change: num(json.output.bstp_nmix_prdy_vrss) };
}

/**
 * 시장별 투자자 매매동향(일별). 한 번에 300거래일이 와서 지수 흐름과 외국인 순매수를 함께 얻는다.
 * (업종 기간별 시세 API 는 한 번에 50일뿐이라 3개월을 못 채운다.)
 */
export async function kisMarketDaily(code: "0001" | "1001") {
  const today = yyyymmdd(new Date(Date.now() + 9 * 3_600_000));
  const json = await get<{ output: { stck_bsop_date: string; bstp_nmix_prpr: string; frgn_ntby_tr_pbmn: string }[] }>(
    "/uapi/domestic-stock/v1/quotations/inquire-investor-daily-by-market",
    "FHPTJ04040000",
    {
      FID_COND_MRKT_DIV_CODE: "U",
      FID_INPUT_ISCD: code,
      FID_INPUT_DATE_1: today,
      FID_INPUT_ISCD_1: code === "0001" ? "KSP" : "KSQ",
      FID_INPUT_DATE_2: today,
      FID_INPUT_ISCD_2: code,
    },
  );
  const rows = json.output.filter((r) => num(r.bstp_nmix_prpr) > 0);
  if (!rows.length) throw new Error(`KIS ${code} 일별 값이 비어 있어요`);
  return {
    /** 오래된 것 → 최신 */
    closes: rows.map((r) => num(r.bstp_nmix_prpr)).reverse(),
    /** 가장 최근 거래일의 외국인 순매수(억 원). 원자료는 백만 원 단위 */
    foreignNetBuy: Math.round(num(rows[0].frgn_ntby_tr_pbmn) / 100),
  };
}

/** 국내 주식 현재가를 한 번에 최대 30종목 */
export async function kisDomesticPrices(codes: string[]) {
  const out = new Map<string, { price: number; changePct: number }>();
  for (let i = 0; i < codes.length; i += 30) {
    const params: Record<string, string> = {};
    codes.slice(i, i + 30).forEach((c, n) => {
      params[`FID_COND_MRKT_DIV_CODE_${n + 1}`] = "J";
      params[`FID_INPUT_ISCD_${n + 1}`] = c;
    });
    const json = await get<{ output: { inter_shrn_iscd: string; inter2_prpr: string; prdy_ctrt: string }[] }>(
      "/uapi/domestic-stock/v1/quotations/intstock-multprice",
      "FHKST11300006",
      params,
    );
    for (const r of json.output) if (r.inter_shrn_iscd) out.set(r.inter_shrn_iscd, { price: price(r.inter2_prpr, r.inter_shrn_iscd), changePct: num(r.prdy_ctrt) });
  }
  return out;
}

/** 국내 주식 일별 종가 (오래된 것 → 최신, 최대 100일) */
export function kisDomesticDaily(code: string) {
  return hourly("kr", [code], async () => {
    const end = new Date(Date.now() + 9 * 3_600_000);
    const start = new Date(end.getTime() - 110 * 86_400_000);
    const json = await get<{ output2: { stck_clpr: string }[] }>(
      "/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",
      "FHKST03010100",
      { FID_COND_MRKT_DIV_CODE: "J", FID_INPUT_ISCD: code, FID_INPUT_DATE_1: yyyymmdd(start), FID_INPUT_DATE_2: yyyymmdd(end), FID_PERIOD_DIV_CODE: "D", FID_ORG_ADJ_PRC: "0" },
    );
    return json.output2.map((r) => num(r.stck_clpr)).filter((n) => n > 0).reverse();
  });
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
  return { price: price(json.output.last, symbol), changePct: num(json.output.rate) };
}

/**
 * 해외 지수·환율 일별 (오래된 것 → 최신).
 * 지수: marketDiv "N", 코드 COMP(나스닥 종합) · SPX(S&P 500)
 * 환율: marketDiv "X", 코드 FX@KRW(원달러)
 */
export async function kisOverseasDaily(marketDiv: "N" | "X", code: string) {
  const end = new Date();
  const start = new Date(end.getTime() - 110 * 86_400_000);
  const json = await get<{ output1: { ovrs_nmix_prpr: string; prdy_ctrt: string; ovrs_nmix_prdy_vrss: string }; output2: { ovrs_nmix_prpr: string }[] }>(
    "/uapi/overseas-price/v1/quotations/inquire-daily-chartprice",
    "FHKST03030100",
    { FID_COND_MRKT_DIV_CODE: marketDiv, FID_INPUT_ISCD: code, FID_INPUT_DATE_1: yyyymmdd(start), FID_INPUT_DATE_2: yyyymmdd(end), FID_PERIOD_DIV_CODE: "D" },
  );
  return {
    value: price(json.output1.ovrs_nmix_prpr, code),
    changePct: num(json.output1.prdy_ctrt),
    change: num(json.output1.ovrs_nmix_prdy_vrss),
    closes: json.output2.map((r) => num(r.ovrs_nmix_prpr)).filter((n) => n > 0).reverse(),
  };
}

/** 해외 주식 일별 종가 (오래된 것 → 최신, 100일) */
export function kisOverseasStockDaily(symbol: string, excd: string) {
  return hourly("us", [excd, symbol], async () => {
    const json = await get<{ output2: { clos: string }[] }>("/uapi/overseas-price/v1/quotations/dailyprice", "HHDFS76240000", {
      AUTH: "",
      EXCD: excd,
      SYMB: symbol,
      GUBN: "0",
      BYMD: "",
      MODP: "1",
    });
    return json.output2.map((r) => num(r.clos)).filter((n) => n > 0).reverse();
  });
}
