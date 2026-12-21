import "server-only";

/**
 * FRED(세인트루이스 연은) 어댑터 — 증권사 API 에 없는 미국 경제 지표.
 * VIXCLS 빅스 · CPIAUCSL CPI · PPIFIS PPI(최종 수요) · DFEDTARU 기준금리 상단
 * DTWEXBGS 달러 인덱스(광의 무역가중, 무료). ICE 달러 인덱스(DXY)는 무료 공식 API 가 없어 이것으로 대신한다.
 * 참고: https://fred.stlouisfed.org/docs/api/fred/
 */

export function fredConfigured() {
  return Boolean(process.env.FRED_API_KEY);
}

const cache = new Map<string, { at: number; data: number[] }>();
const TTL = 30 * 60_000;

/** 최근 관측값 (최신 → 오래된 순) */
async function observations(seriesId: string, limit: number): Promise<number[]> {
  const key = `${seriesId}:${limit}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.data;
  const url = new URL("https://api.stlouisfed.org/fred/series/observations");
  url.searchParams.set("series_id", seriesId);
  url.searchParams.set("api_key", process.env.FRED_API_KEY!);
  url.searchParams.set("file_type", "json");
  url.searchParams.set("sort_order", "desc");
  url.searchParams.set("limit", String(limit));
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`FRED ${seriesId} 실패 (${res.status})`);
  const json = (await res.json()) as { observations: { value: string }[] };
  // 휴일은 "." 로 들어온다
  const data = json.observations.map((o) => Number(o.value)).filter(Number.isFinite);
  cache.set(key, { at: Date.now(), data });
  return data;
}

export async function fredVix() {
  const [last, prev] = await observations("VIXCLS", 5);
  return { value: last, changePct: prev ? ((last - prev) / prev) * 100 : 0 };
}

export async function fredDollarIndex(days: number) {
  const obs = await observations("DTWEXBGS", Math.max(days + 5, 10));
  const [last, prev] = obs;
  const base = obs[Math.min(days, obs.length - 1)] ?? prev;
  return {
    value: last,
    changePct: base ? ((last - base) / base) * 100 : 0,
    spark: obs.slice(0, days + 1).reverse(),
  };
}

/** 전년 대비 % (월간 지수) */
async function yoy(seriesId: string) {
  const obs = await observations(seriesId, 13);
  if (obs.length < 13) throw new Error(`${seriesId} 데이터 부족`);
  return ((obs[0] - obs[12]) / obs[12]) * 100;
}

export async function fredCpiYoy() {
  return yoy("CPIAUCSL");
}

export async function fredPpiYoy() {
  return yoy("PPIFIS");
}

export async function fredFedFundsUpper() {
  const [last] = await observations("DFEDTARU", 3);
  return last;
}

/** 6개월 전 대비 기준금리 상단 변화(%p). 음수면 인하 중 */
export async function fredFedFundsChange6m() {
  const obs = await observations("DFEDTARU", 200);
  return obs[0] - (obs[182] ?? obs.at(-1)!);
}
