// 브리핑 규칙 모음 — 데이터 출처와 무관한 순수 함수라서 테스트·교체가 쉽다.
import { EXCLUDED_SECTORS, MAX_TRACKED_SECTORS, SECTORS } from "../sample-data";
import type { GoalState, NewsItem, Phase, QuarterReturn, SectorDef } from "../types";

// ───────────── 시장 날씨 (빅스) ─────────────

export type WeatherKind = "clear" | "cloudy" | "storm";
export interface Weather {
  kind: WeatherKind;
  label: "맑음" | "흐림" | "폭풍";
  text: string;
}

/** 빅스 20 미만 맑음, 20~30 흐림, 30 이상 폭풍 */
export function marketWeather(vix: number): Weather {
  if (vix < 20) return { kind: "clear", label: "맑음", text: "시장이 예상하는 변동성이 낮아요. 평온한 편이에요." };
  if (vix < 30) return { kind: "cloudy", label: "흐림", text: "불안이 조금 커졌어요. 큰 일정 앞뒤로 흔들릴 수 있어요." };
  return { kind: "storm", label: "폭풍", text: "공포가 큰 상태예요. 급하게 사고팔기보다 흐름을 지켜볼 때예요." };
}

// ───────────── 경기 국면 ─────────────

export interface PhaseResult {
  phase: Phase;
  reason: string;
}

/**
 * 경기 국면 추정 (단순 규칙):
 * - 금리 내리는 중 + 코스피 3개월 상승  → 회복기
 * - 금리 오르거나 그대로 + 코스피 상승 → 확장기
 * - 금리 오르거나 그대로 + 코스피 하락 → 둔화기
 * - 금리 내리는 중 + 코스피 하락      → 침체기
 * 금리 방향은 미국 기준금리 6개월 변화(±0.25%p 기준)로 본다.
 */
export function estimatePhase(input: { kospi3mPct: number; rateChange6m: number; cpiYoy: number }): PhaseResult {
  const falling = input.rateChange6m <= -0.25;
  const up = input.kospi3mPct >= 0;
  const rateText = falling ? "금리가 내려가는 중이고" : input.rateChange6m >= 0.25 ? "금리가 오르는 중이고" : "금리가 그대로이고";
  const mktText = `코스피는 3개월 ${up ? "+" : ""}${input.kospi3mPct.toFixed(1)}%`;
  if (falling && up) return { phase: "회복기", reason: `${rateText} ${mktText}라서 회복기로 봐요.` };
  if (!falling && up) return { phase: "확장기", reason: `${rateText} ${mktText}라서 확장기로 봐요.` };
  if (!falling && !up) return { phase: "둔화기", reason: `${rateText} ${mktText}라서 둔화기로 봐요.` };
  return { phase: "침체기", reason: `${rateText} ${mktText}라서 침체기로 봐요.` };
}

export interface Favor {
  favorable: boolean;
  note: string;
}

/** 섹터가 지금 국면에 유리한지 (기획서 섹터별 주기 표 기준) */
export function sectorFavor(sector: SectorDef, phase: Phase, month: number): Favor {
  if (sector.favorablePhases.length === 0) {
    return { favorable: false, note: `${sector.short}은(는) 경기 국면보다 ${sector.favorableEnv}이 더 중요해요.` };
  }
  let favorable = sector.favorablePhases.includes(phase);
  let note = favorable ? `${phase}에 유리한 편이에요 (${sector.favorableEnv}).` : `${sector.favorablePhases.join("·")}에 유리한 섹터라 지금(${phase})은 중립이에요.`;
  // 계절성: 화장품은 9~11월(4분기 쇼핑 시즌 전)
  if (sector.id === "beauty" && month >= 9 && month <= 11) {
    favorable = true;
    note = "4분기 쇼핑 시즌(광군제·블랙 프라이데이) 앞이라 계절적으로 유리해요.";
  }
  // AI: CES(1월)·GTC(3월) 한 달 전
  if (sector.id === "ai" && (month === 12 || month === 2) && !favorable) {
    favorable = true;
    note = "CES·GTC 같은 기술 이벤트 한 달 전이라 기대가 붙기 쉬워요.";
  }
  return { favorable, note };
}

// ───────────── 오늘 꼭 볼 뉴스 3건 ─────────────

/**
 * 기획서의 선정 기준을 그대로 적용:
 * 1) 추적 섹터·관심 종목 관련만 후보
 * 2) 이번 주 일정과 이어진 뉴스 먼저
 * 3) 숫자·결정이 있는 뉴스를 전망·의견보다 앞에
 * 4) 같은 사건은 하나로 묶기
 * 5) 가능하면 서로 다른 섹터에서
 */
export function pickNews(pool: NewsItem[], tracked: string[], watchlist: string[], weekEventIds: string[], count = 3): NewsItem[] {
  const candidates = pool.filter((n) => tracked.includes(n.sectorId) || n.stockCodes?.some((c) => watchlist.includes(c)));
  const score = (n: NewsItem) =>
    (n.relatedEventId && weekEventIds.includes(n.relatedEventId) ? 100 : 0) +
    (n.hasHardFact ? 10 : 0) +
    (n.stockCodes?.some((c) => watchlist.includes(c)) ? 5 : 0);
  const sorted = [...candidates].sort((a, b) => score(b) - score(a) || b.publishedAt.localeCompare(a.publishedAt));
  const seenStory = new Set<string>();
  const unique = sorted.filter((n) => (seenStory.has(n.storyKey) ? false : (seenStory.add(n.storyKey), true)));
  const picked: NewsItem[] = [];
  const usedSector = new Set<string>();
  for (const n of unique) {
    if (picked.length >= count) break;
    if (!usedSector.has(n.sectorId)) {
      picked.push(n);
      usedSector.add(n.sectorId);
    }
  }
  for (const n of unique) {
    if (picked.length >= count) break;
    if (!picked.includes(n)) picked.push(n);
  }
  return picked;
}

// ───────────── 목표 계산 ─────────────

export interface GoalView {
  principal: number;
  totalDeposits: number;
  cumulativeProfit: number;
  monthlyAvgProfit: number;
  thisMonthProfit: number;
  todayProfit?: number;
  months: number;
  /** 다음 단계 목표(월 수익) */
  next: number;
  nextIndex: number;
  progressToNext: number;
  /** 전체 막대에서의 위치(0~1). 마일스톤 간격을 같은 폭으로 본다 */
  barPosition: number;
  /** 지금 속도라면 다음 단계까지 걸리는 달 수. 계산 불가면 null */
  monthsToNext: number | null;
  /** 월 수익률 (평균 수익 ÷ 평균 원금) */
  monthlyReturn: number;
  /** 연 10% 가정 시 월 300만 원에 필요한 원금 */
  requiredPrincipalFor: (monthly: number, annualPct?: number) => number;
}

export function goalView(g: GoalState, thisMonth: string): GoalView {
  const totalDeposits = g.deposits.reduce((a, b) => a + b.amount, 0);
  const cumulativeProfit = g.profits.reduce((a, b) => a + b.amount, 0);
  const principal = g.initialPrincipal + totalDeposits;
  const months = Math.max(g.profits.length, 1);
  const monthlyAvgProfit = Math.round(cumulativeProfit / months);
  const thisMonthProfit = g.profits.find((p) => p.month === thisMonth)?.amount ?? 0;
  const ref = Math.max(monthlyAvgProfit, 0);
  const nextIndex = g.milestones.findIndex((m) => m > ref);
  const ni = nextIndex === -1 ? g.milestones.length - 1 : nextIndex;
  const next = g.milestones[ni];
  const prev = ni === 0 ? 0 : g.milestones[ni - 1];
  const progressToNext = Math.min(1, Math.max(0, ref / next));
  const seg = 1 / g.milestones.length;
  const barPosition = Math.min(1, ni * seg + seg * Math.min(1, Math.max(0, (ref - prev) / (next - prev))));

  // 지금 속도: 월 수익률 r 이 그대로이고, 매달 평균 입금액만큼 원금이 늘어난다고 가정
  const avgPrincipal = g.initialPrincipal + totalDeposits / 2;
  const monthlyReturn = avgPrincipal > 0 ? monthlyAvgProfit / avgPrincipal : 0;
  const avgDeposit = g.deposits.length ? totalDeposits / Math.max(months, g.deposits.length) : 0;
  let monthsToNext: number | null = null;
  if (monthlyReturn > 0 && ref < next) {
    let p = principal;
    for (let m = 1; m <= 600; m++) {
      p = p * (1 + monthlyReturn) + avgDeposit;
      if (p * monthlyReturn >= next) {
        monthsToNext = m;
        break;
      }
    }
  } else if (ref >= next) monthsToNext = 0;

  return {
    principal,
    totalDeposits,
    cumulativeProfit,
    monthlyAvgProfit,
    thisMonthProfit,
    todayProfit: g.todayProfit,
    months,
    next,
    nextIndex: ni,
    progressToNext,
    barPosition,
    monthsToNext,
    monthlyReturn,
    requiredPrincipalFor: (monthly, annualPct = 10) => Math.round((monthly * 12) / (annualPct / 100)),
  };
}

// ───────────── 분기 섹터 검토 ─────────────

export interface ReviewCandidate {
  sectorId: string;
  name: string;
  type: "교체 후보" | "추가 후보";
  quarters: { quarter: string; relPct: number }[];
  phaseFit: boolean;
}

/** 2분기 연속 코스피보다 약한 추적 섹터 → 교체 후보, 강한 비추적 섹터 → 추가 후보 */
export function sectorReview(returns: QuarterReturn[], tracked: string[], phase: Phase): ReviewCandidate[] {
  const quarters = [...new Set(returns.map((r) => r.quarter))].sort().slice(-2);
  if (quarters.length < 2) return [];
  const out: ReviewCandidate[] = [];
  for (const s of SECTORS) {
    if (EXCLUDED_SECTORS.includes(s.name)) continue;
    const qs = quarters.map((q) => {
      const r = returns.find((x) => x.sectorId === s.id && x.quarter === q);
      return r ? { quarter: q, relPct: Math.round((r.sectorPct - r.kospiPct) * 10) / 10 } : null;
    });
    if (qs.some((q) => q === null)) continue;
    const rel = qs as { quarter: string; relPct: number }[];
    const isTracked = tracked.includes(s.id);
    const phaseFit = s.favorablePhases.includes(phase);
    if (isTracked && rel.every((q) => q.relPct < 0)) out.push({ sectorId: s.id, name: s.name, type: "교체 후보", quarters: rel, phaseFit });
    if (!isTracked && rel.every((q) => q.relPct > 0)) out.push({ sectorId: s.id, name: s.name, type: "추가 후보", quarters: rel, phaseFit });
  }
  return out;
}

export { MAX_TRACKED_SECTORS };
