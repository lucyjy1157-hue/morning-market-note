import "server-only";
import {
  SAMPLE_MACRO,
  SAMPLE_MARKET,
  SAMPLE_NOTES,
  SAMPLE_PERIOD_CHANGE,
  SAMPLE_SECTOR_CHANGE,
  SAMPLE_STOCK_QUOTES,
  SECTORS,
  STOCKS,
} from "../sample-data";
import type { MacroItem, MarketSnapshot, Period, Quote, SectorPerf, StockQuote } from "../types";
import { fredConfigured, fredCpiYoy, fredDollarIndex, fredFedFundsChange6m, fredFedFundsUpper, fredPpiYoy, fredVix } from "./fred";
import {
  kisConfigured,
  kisDomesticDaily,
  kisDomesticIndex,
  kisDomesticPrices,
  kisMarketDaily,
  kisOverseasDaily,
  kisOverseasPrice,
  kisOverseasStockDaily,
} from "./kis";

/**
 * 시장 데이터 진입점. 화면은 getMarketSnapshot() 만 부른다.
 * 출처(KIS·FRED·샘플)를 바꿔도 이 함수의 반환 모양(MarketSnapshot)은 그대로다.
 * 키가 없거나 호출이 실패한 항목은 샘플로 채우고 sampleParts 에 이름을 남긴다.
 */

export const PERIOD_DAYS: Record<Period, number> = { "1d": 1, "1w": 5, "1m": 21, "3m": 63 };
export const PERIOD_LABEL: Record<Period, string> = { "1d": "1일", "1w": "1주", "1m": "1개월", "3m": "3개월" };

export function parsePeriod(v: string | string[] | undefined): Period {
  return v === "1w" || v === "1m" || v === "3m" ? v : "1d";
}

/** 샘플용 흐름선: 시작점에서 기간 변화율만큼 움직이는 결정적(seed) 곡선 */
function sampleSpark(seed: number, changePct: number, points = 24): number[] {
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280 - 0.5;
  };
  const out: number[] = [];
  let noise = 0;
  for (let i = 0; i <= points; i++) {
    noise = noise * 0.6 + rand() * Math.max(Math.abs(changePct), 0.6) * 0.5;
    const trend = (changePct * i) / points;
    out.push(100 + trend + (i === 0 || i === points ? 0 : noise));
  }
  return out;
}

/**
 * 최근 days 거래일 구간. 마지막 값은 현재가로 맞춘다.
 * 일별 목록의 마지막이 전일 종가면(오늘 줄이 아직 없음) 현재가를 덧붙이고, 오늘 줄이면 바꿔 넣는다.
 */
function windowOf(closes: number[], days: number, now: number, prev: number): number[] {
  const last = closes.at(-1) ?? 0;
  const todayMissing = Math.abs(last - prev) / prev < 0.0002;
  const all = todayMissing ? [...closes, now] : [...closes.slice(0, -1), now];
  if (all.length < days + 1) throw new Error(`일별 종가가 ${days}일치보다 적어요`);
  return all.slice(-days - 1);
}
const pct = (closes: number[]) => (closes.length > 1 ? ((closes.at(-1)! - closes[0]) / closes[0]) * 100 : NaN);
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function buildSample(period: Period, watchlist: string[]): MarketSnapshot {
  const pc = SAMPLE_PERIOD_CHANGE[period];
  const seeds = { kospi: 11, kosdaq: 23, nasdaq: 37, sp500: 41 };
  const q = (key: keyof typeof seeds): Quote => ({
    value: SAMPLE_MARKET[key].value,
    changePct: pc[key],
    spark: sampleSpark(seeds[key] * (period.length + 3), pc[key]),
  });
  const kospi = q("kospi");
  const sectorChange = SAMPLE_SECTOR_CHANGE[period];
  const sectors: SectorPerf[] = SECTORS.filter((s) => s.id in sectorChange).map((s) => ({
    id: s.id,
    name: s.name,
    changePct: sectorChange[s.id],
    relPct: round(sectorChange[s.id] - kospi.changePct, 1),
  }));
  return {
    asOf: "15:30",
    period,
    isSample: true,
    quotesLive: false,
    sampleParts: ["지수", "환율", "달러 인덱스", "빅스", "섹터", "종목", "물가·금리"],
    kospi,
    kosdaq: q("kosdaq"),
    nasdaq: q("nasdaq"),
    sp500: q("sp500"),
    usdkrw: { value: SAMPLE_MARKET.usdkrw.value, change: pc.usdkrw, changePct: (pc.usdkrw / SAMPLE_MARKET.usdkrw.value) * 100 },
    dollarIndex: { ...SAMPLE_MARKET.dollarIndex, source: "샘플" },
    vix: SAMPLE_MARKET.vix,
    sectors,
    stocks: sampleStocks(watchlist, period, kospi.changePct, pc.nasdaq),
    macro: SAMPLE_MACRO,
    foreignNetBuy: SAMPLE_MARKET.foreignNetBuy,
    usMarketNote: SAMPLE_NOTES.us,
    intradayNote: { "0910": SAMPLE_NOTES["0910"], "1200": SAMPLE_NOTES["1200"] },
    closingNote: SAMPLE_NOTES.closing,
  };
}

function sampleStocks(codes: string[], period: Period, kospiPct: number, nasdaqPct: number): StockQuote[] {
  const all = new Set([...codes, ...STOCKS.map((s) => s.code)]);
  return [...all]
    .map((code) => {
      const info = STOCKS.find((s) => s.code === code);
      const q = SAMPLE_STOCK_QUOTES[code];
      if (!info || !q) return null;
      // 기간 등락 = (같은 기간 섹터 또는 나스닥 등락) + (그 종목만의 1일 초과 등락). 샘플용 근사치.
      let changePct = q.changePct;
      if (period !== "1d") {
        const sector1d = info.market === "KR" ? SAMPLE_SECTOR_CHANGE["1d"][info.sectorId] : SAMPLE_PERIOD_CHANGE["1d"].nasdaq;
        const sectorP = info.market === "KR" ? SAMPLE_SECTOR_CHANGE[period][info.sectorId] : SAMPLE_PERIOD_CHANGE[period].nasdaq;
        changePct = round(sectorP + (q.changePct - sector1d));
      }
      const base = info.market === "KR" ? kospiPct : nasdaqPct;
      return { ...info, price: q.price, changePct, relPct: round(changePct - base, 1), why: q.why };
    })
    .filter((x): x is StockQuote => x !== null);
}

/** 항목별로 시도하고, 실패하면 샘플 값을 유지 */
async function attempt<T>(label: string, parts: Set<string>, fn: () => Promise<T>): Promise<T | null> {
  try {
    const v = await fn();
    parts.delete(label);
    return v;
  } catch (e) {
    console.warn(`[data] ${label} 실시간 데이터 실패 → 샘플 유지:`, (e as Error).message);
    return null;
  }
}

export async function getMarketSnapshot(period: Period = "1d", watchlist: string[] = []): Promise<MarketSnapshot> {
  const snap = buildSample(period, watchlist);
  const hasKis = kisConfigured();
  const hasFred = fredConfigured();
  if (!hasKis && !hasFred) return snap;

  const parts = new Set(snap.sampleParts);
  const days = PERIOD_DAYS[period];

  if (hasKis) {
    // 1일은 등락률은 하루치, 흐름선은 최근 한 달을 보여 준다
    const sparkDays = period === "1d" ? PERIOD_DAYS["1m"] : days;
    // 샘플 해설 문장이 실제 시세 옆에 붙지 않게 비운다
    snap.foreignNetBuy = undefined;
    snap.usMarketNote = snap.closingNote = "";
    snap.intradayNote = { "0910": "", "1200": "" };

    const indices = attempt("지수", parts, async () => {
      const kr = async (code: "0001" | "1001"): Promise<Quote & { foreign: number }> => {
        const [now, daily] = await Promise.all([kisDomesticIndex(code), kisMarketDaily(code)]);
        const spark = windowOf(daily.closes, sparkDays, now.value, now.value - now.change);
        return { value: now.value, changePct: period === "1d" ? now.changePct : round(pct(spark)), spark, foreign: daily.foreignNetBuy };
      };
      const us = async (code: "COMP" | "SPX"): Promise<Quote> => {
        const r = await kisOverseasDaily("N", code);
        const spark = windowOf(r.closes, sparkDays, r.value, r.value - r.change);
        return { value: r.value, changePct: period === "1d" ? r.changePct : round(pct(spark)), spark };
      };
      const [kospi, kosdaq, nasdaq, sp500] = await Promise.all([kr("0001"), kr("1001"), us("COMP"), us("SPX")]);
      const { foreign, ...k } = kospi;
      Object.assign(snap, { kospi: k, kosdaq: { value: kosdaq.value, changePct: kosdaq.changePct, spark: kosdaq.spark }, nasdaq, sp500 });
      snap.foreignNetBuy = Number.isFinite(foreign) ? foreign : undefined;
    });
    const fx = attempt("환율", parts, async () => {
      const r = await kisOverseasDaily("X", "FX@KRW");
      const base = period === "1d" ? r.value - r.change : windowOf(r.closes, days, r.value, r.value - r.change)[0];
      const change = r.value - base;
      snap.usdkrw = { value: r.value, change: round(change, 1), changePct: round((change / base) * 100) };
    });
    const stocks = attempt("종목", parts, async () => {
      const codes = new Set([...watchlist, ...SECTORS.flatMap((s) => (s.tracked ? s.leaders : []))]);
      const infos = [...codes].map((c) => STOCKS.find((s) => s.code === c)).filter((x) => x !== undefined);
      const krNow = kisDomesticPrices(infos.filter((i) => i.market === "KR").map((i) => i.code));
      return Promise.all(
        infos.map(async (info) => {
          const kr = info.market === "KR";
          const exchange = info.exchange ?? "NAS";
          const now = kr ? (await krNow).get(info.code) : await kisOverseasPrice(info.code, exchange);
          if (!now) throw new Error(`${info.name} 시세가 없어요`);
          const changePct =
            period === "1d" ? now.changePct : round(pct(windowOf(await (kr ? kisDomesticDaily(info.code) : kisOverseasStockDaily(info.code, exchange)), days, now.price, now.price / (1 + now.changePct / 100))));
          return { info, price: now.price, changePct };
        }),
      );
    });
    await Promise.all([indices, fx]);
    const got = await stocks;
    // 종목·섹터는 지수 대비로 보여 주므로 지수까지 실제일 때만 바꾼다
    if (got && !parts.has("지수")) {
      snap.stocks = got.map(({ info, price, changePct }) => {
        const base = info.market === "KR" ? snap.kospi.changePct : snap.nasdaq.changePct;
        return { ...info, price, changePct, relPct: round(changePct - base, 1), why: "" };
      });
      // 섹터 등락 = 대표 종목(한국) 등락의 단순 평균. 조선·방산처럼 거래소 업종 지수가 없는 테마도 같은 방식으로 잰다.
      snap.sectors = SECTORS.filter((s) => s.tracked).map((s) => {
        const moves = snap.stocks.filter((q) => s.leaders.includes(q.code) && q.market === "KR").map((q) => q.changePct);
        const avg = moves.length ? moves.reduce((a, b) => a + b, 0) / moves.length : 0;
        return { id: s.id, name: s.name, changePct: round(avg), relPct: round(avg - snap.kospi.changePct, 1) };
      });
      parts.delete("섹터");
      snap.quotesLive = true;
    } else parts.add("종목");
    snap.asOf = new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" }).format(new Date());
  }

  if (hasFred) {
    await attempt("빅스", parts, async () => {
      snap.vix = await fredVix();
    });
    await attempt("달러 인덱스", parts, async () => {
      const d = await fredDollarIndex(days);
      snap.dollarIndex = { value: round(d.value), changePct: round(d.changePct), spark: d.spark, source: "FRED 광의 달러지수" };
    });
    await attempt("물가·금리", parts, async () => {
      const [cpi, ppi, ff] = await Promise.all([fredCpiYoy(), fredPpiYoy(), fredFedFundsUpper()]);
      const macro: MacroItem[] = SAMPLE_MACRO.map((m) =>
        m.id === "cpi" ? { ...m, value: `${cpi.toFixed(1)}%` } : m.id === "ppi" ? { ...m, value: `${ppi.toFixed(1)}%` } : m.id === "fedfunds" ? { ...m, value: `${ff.toFixed(2)}%` } : m,
      );
      snap.macro = macro;
      // 한국 기준금리는 FRED 에 없어 샘플 값을 유지한다(대시보드가 따로 표시).
    });
  }

  snap.sampleParts = [...parts];
  snap.isSample = snap.sampleParts.length > 0;
  return snap;
}

export interface PhaseInputs {
  kospi3mPct: number;
  rateChange6m: number;
  cpiYoy: number;
  isSample: boolean;
}

/** 경기 국면 추정에 쓰는 입력값 */
export async function getPhaseInputs(): Promise<PhaseInputs> {
  const out: PhaseInputs = { kospi3mPct: SAMPLE_PERIOD_CHANGE["3m"].kospi, rateChange6m: -0.5, cpiYoy: 2.8, isSample: true };
  let live = 0;
  if (kisConfigured()) {
    const closes = await kisMarketDaily("0001")
      .then((r) => r.closes.slice(-PERIOD_DAYS["3m"] - 1))
      .catch(() => null);
    if (closes && closes.length > PERIOD_DAYS["3m"]) {
      out.kospi3mPct = round(pct(closes));
      live++;
    }
  }
  if (fredConfigured()) {
    const [rc, cpi] = await Promise.all([fredFedFundsChange6m().catch(() => null), fredCpiYoy().catch(() => null)]);
    if (rc != null) out.rateChange6m = rc;
    if (cpi != null) out.cpiYoy = cpi;
    if (rc != null && cpi != null) live++;
  }
  out.isSample = live < 2;
  return out;
}
