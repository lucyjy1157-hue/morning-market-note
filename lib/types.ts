// 앱 전체에서 쓰는 데이터 모양. 화면은 이 타입만 알고, 출처(샘플·KIS·FRED)는 모른다.

export type Market = "KR" | "US";
export type Period = "1d" | "1w" | "1m" | "3m";
export type Phase = "회복기" | "확장기" | "둔화기" | "침체기";
export type BriefSlot = "0730" | "0910" | "1200" | "1700";

export interface Quote {
  value: number;
  changePct: number;
  change?: number;
  /** 선택한 기간의 흐름 (작은 선 그래프용) */
  spark?: number[];
}

export interface SectorDef {
  id: string;
  name: string;
  short: string;
  /** 주기의 성격 (기획서 섹터별 주기 표) */
  cycle: string;
  /** 유리한 환경 */
  favorableEnv: string;
  /** 브리핑에서 볼 신호 */
  signals: string[];
  /** 유리한 경기 국면. 빈 배열이면 국면과 거의 무관 */
  favorablePhases: Phase[];
  /** 계절성 등 국면 외 가산 조건 설명 */
  extraRule?: string;
  /** 대표 종목 코드 */
  leaders: string[];
  tracked: boolean;
}

export interface SectorPerf {
  id: string;
  name: string;
  changePct: number;
  /** 코스피 대비 %p */
  relPct: number;
}

export interface StockInfo {
  code: string;
  name: string;
  market: Market;
  sectorId: string;
  /** 무엇으로 돈을 버는지 */
  business: string;
  currency: "KRW" | "USD";
  exchange?: "NAS" | "NYS" | "AMS";
}

export interface StockQuote extends StockInfo {
  price: number;
  changePct: number;
  /** 기준 지수 대비 %p (한국=코스피, 미국=나스닥) */
  relPct: number;
  /** 최근 등락 이유 (쉬운 말) */
  why: string;
}

export interface MacroItem {
  id: "cpi" | "ppi" | "fedfunds" | "bok";
  name: string;
  value: string;
  note: string;
  nextEventId?: string;
}

export interface MarketSnapshot {
  asOf: string;
  period: Period;
  isSample: boolean;
  /** 지수·종목·섹터가 모두 실제 시세인지 */
  quotesLive: boolean;
  /** 샘플로 채워진 항목 이름 */
  sampleParts: string[];
  kospi: Quote;
  kosdaq: Quote;
  nasdaq: Quote;
  sp500: Quote;
  usdkrw: Quote & { change: number };
  dollarIndex: Quote & { source: string };
  vix: Quote;
  sectors: SectorPerf[];
  stocks: StockQuote[];
  macro: MacroItem[];
  /** 외국인 순매수(억 원) */
  foreignNetBuy?: number;
  usMarketNote: string;
  intradayNote: Record<"0910" | "1200", string>;
  closingNote: string;
}

export type EventKind = "indicator" | "industry" | "market";

export interface CalendarEvent {
  id: string;
  /** 같은 종류 일정을 해마다 잇는 키 (예: us-cpi) */
  seriesKey: string;
  title: string;
  kind: EventKind;
  country: "미국" | "한국" | "중국" | "미국·한국";
  /** YYYY-MM-DD. 날짜 미확인이면 대략 위치 */
  date: string;
  endDate?: string;
  /** 한국 시각 HH:MM */
  timeKst?: string;
  dateStatus: "confirmed" | "unconfirmed";
  dateNote?: string;
  sectors: string[];
  why: string;
  prepare?: string;
  sourceUrl?: string;
  custom?: boolean;
}

export interface CalendarRecord {
  id: string;
  eventId: string;
  seriesKey: string;
  eventTitle: string;
  date: string;
  result: string;
  kospiPct: number;
  nasdaqPct?: number;
  sectorMoves: { sectorId: string; relPct: number }[];
  stockMoves?: { code: string; changePct: number }[];
  memo: string;
  isSample?: boolean;
}

export interface NewsItem {
  id: string;
  sectorId: string;
  source: string;
  publishedAt: string;
  title: string;
  impact: string;
  url: string;
  /** 같은 사건 묶음 키 */
  storyKey: string;
  /** 숫자나 결정이 있는 뉴스 (실적·수주·규제·금리) */
  hasHardFact: boolean;
  relatedEventId?: string;
  stockCodes?: string[];
}

export interface GoalState {
  startedOn: string;
  initialPrincipal: number;
  milestones: number[];
  deposits: { month: string; amount: number }[];
  profits: { month: string; amount: number }[];
  todayProfit?: number;
}

export interface DiaryEntry {
  date: string;
  body: string;
}

export interface Settings {
  displayName: string;
  briefTimes: Record<BriefSlot, string>;
  pushEnabled: boolean;
  kakaoEnabled: boolean;
  trackedSectors: string[];
  watchlist: string[];
  onboarded: boolean;
}

export interface QuarterReturn {
  sectorId: string;
  quarter: string;
  sectorPct: number;
  kospiPct: number;
}
