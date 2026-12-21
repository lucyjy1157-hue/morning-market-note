/**
 * 샘플 데이터 — API 를 붙이기 전에도 모든 화면이 채워져 보이도록 모아 둔 파일.
 *
 * - 시세·지표 숫자는 "있을 법한" 예시일 뿐 실제 시세가 아니다. 화면 위에 "샘플 데이터" 표시가 붙는다.
 * - 캘린더 일정 날짜는 공식 사이트에서 확인한 것만 confirmed 로 두고, 나머지는 unconfirmed("날짜 확인 필요").
 *   확인일: 2026-12-21. 출처 링크는 각 일정의 sourceUrl 에 있다.
 */
import type {
  CalendarEvent,
  CalendarRecord,
  GoalState,
  MacroItem,
  NewsItem,
  Period,
  QuarterReturn,
  SectorDef,
  StockInfo,
} from "./types";

// ───────────────────────── 섹터 (기획서 '섹터별 주기' 표) ─────────────────────────

export const SECTORS: SectorDef[] = [
  {
    id: "ai",
    name: "AI·빅테크(로봇)",
    short: "AI·빅테크",
    cycle: "성장주, 금리에 민감",
    favorableEnv: "금리 하락기, 기술 이벤트 전",
    signals: ["미국 금리", "빅테크 실적", "CES·GTC"],
    favorablePhases: ["회복기", "둔화기"],
    extraRule: "CES(1월)·GTC(3월) 한 달 전부터는 이벤트 기대가 붙는 편",
    leaders: ["035420", "MSFT", "GOOGL"],
    tracked: true,
  },
  {
    id: "semi",
    name: "반도체",
    short: "반도체",
    cycle: "메모리 업황 사이클(수요, 재고, 가격)",
    favorableEnv: "경기 회복 초기, 재고 감소기",
    signals: ["메모리 가격", "한국 반도체 수출", "엔비디아 실적"],
    favorablePhases: ["회복기"],
    leaders: ["005930", "000660", "NVDA"],
    tracked: true,
  },
  {
    id: "beauty",
    name: "화장품",
    short: "화장품",
    cycle: "소비 경기와 계절성",
    favorableEnv: "소비 회복기, 4분기 쇼핑 시즌 전",
    signals: ["화장품 수출", "광군제·블랙 프라이데이", "환율"],
    favorablePhases: ["회복기", "확장기"],
    extraRule: "9~11월은 광군제·블랙 프라이데이 앞이라 계절적으로 유리",
    leaders: ["090430", "192820"],
    tracked: true,
  },
  {
    id: "finance",
    name: "금융",
    short: "금융",
    cycle: "금리와 경기에 연동",
    favorableEnv: "경기 확장기, 금리가 높게 유지될 때",
    signals: ["한국은행 금리", "시장 금리", "주주환원 정책"],
    favorablePhases: ["확장기"],
    leaders: ["105560", "055550"],
    tracked: true,
  },
  {
    id: "ship",
    name: "조선",
    short: "조선",
    cycle: "수주 뒤 몇 년에 걸쳐 실적이 나는 긴 사이클",
    favorableEnv: "발주 증가기, 선가 상승기",
    signals: ["신규 수주", "신조선가", "환율"],
    favorablePhases: ["확장기"],
    leaders: ["009540", "042660"],
    tracked: true,
  },
  {
    id: "defense",
    name: "방산",
    short: "방산",
    cycle: "경기보다 지정학과 정부 예산",
    favorableEnv: "국방비 증액, 수출 계약",
    signals: ["수출 계약 소식", "각국 국방 예산"],
    favorablePhases: [],
    extraRule: "경기 국면보다 수출 계약·국방 예산 뉴스가 더 중요",
    leaders: ["012450", "079550"],
    tracked: true,
  },
  // 추적하지 않는 섹터 (분기 검토의 추가 후보용). 바이오는 운영 원칙상 계속 제외.
  { id: "battery", name: "2차전지", short: "2차전지", cycle: "전기차 수요와 원자재 가격", favorableEnv: "전기차 판매 증가기", signals: ["리튬 가격", "전기차 판매"], favorablePhases: ["회복기", "확장기"], leaders: [], tracked: false },
  { id: "auto", name: "자동차", short: "자동차", cycle: "소비 경기와 환율", favorableEnv: "원화 약세, 수출 호조", signals: ["자동차 수출", "환율"], favorablePhases: ["확장기"], leaders: [], tracked: false },
  { id: "telecom", name: "통신", short: "통신", cycle: "경기 방어, 배당", favorableEnv: "경기 둔화기", signals: ["배당 정책"], favorablePhases: ["둔화기", "침체기"], leaders: [], tracked: false },
  { id: "power", name: "전력기기", short: "전력기기", cycle: "전력망 투자 사이클", favorableEnv: "데이터센터·전력망 투자 증가기", signals: ["변압기 수주", "미국 전력망 투자"], favorablePhases: ["확장기"], leaders: [], tracked: false },
];

export const EXCLUDED_SECTORS = ["바이오"];
export const MAX_TRACKED_SECTORS = 7;

// ───────────────────────── 종목 ─────────────────────────

export const STOCKS: StockInfo[] = [
  { code: "005930", name: "삼성전자", market: "KR", sectorId: "semi", currency: "KRW", business: "메모리 반도체(D램·낸드)와 스마트폰, 가전을 팔아 돈을 벌어요. 이익의 큰 몫이 메모리 가격에 따라 달라져요." },
  { code: "000660", name: "SK하이닉스", market: "KR", sectorId: "semi", currency: "KRW", business: "D램과 낸드, AI 서버용 고대역폭 메모리(HBM)를 만들어 팔아요. 엔비디아 같은 AI 칩 회사가 큰 고객이에요." },
  { code: "090430", name: "아모레퍼시픽", market: "KR", sectorId: "beauty", currency: "KRW", business: "설화수·라네즈 같은 화장품 브랜드를 국내외에 팔아요. 중국·미국 판매와 면세점 실적이 중요해요." },
  { code: "192820", name: "코스맥스", market: "KR", sectorId: "beauty", currency: "KRW", business: "다른 브랜드의 화장품을 대신 만들어 주는 회사(ODM)예요. 인디 브랜드 수출이 늘면 주문도 늘어요." },
  { code: "105560", name: "KB금융", market: "KR", sectorId: "finance", currency: "KRW", business: "은행·카드·증권·보험을 거느린 금융지주예요. 예대마진(대출 이자 − 예금 이자)이 핵심 수익원이에요." },
  { code: "055550", name: "신한지주", market: "KR", sectorId: "finance", currency: "KRW", business: "신한은행을 중심으로 한 금융지주예요. 금리 수준과 배당·자사주 같은 주주환원 정책이 주가에 영향을 줘요." },
  { code: "009540", name: "HD한국조선해양", market: "KR", sectorId: "ship", currency: "KRW", business: "HD현대중공업 등 조선 계열사를 거느린 중간 지주사예요. LNG선·컨테이너선 수주가 몇 년 뒤 매출이 돼요." },
  { code: "042660", name: "한화오션", market: "KR", sectorId: "ship", currency: "KRW", business: "LNG운반선과 군함(잠수함)을 만들어요. 상선 수주와 해외 방산 사업을 함께 봐야 해요." },
  { code: "012450", name: "한화에어로스페이스", market: "KR", sectorId: "defense", currency: "KRW", business: "K9 자주포와 항공기 엔진을 만들어요. 유럽·중동 수출 계약이 실적을 좌우해요." },
  { code: "079550", name: "LIG넥스원", market: "KR", sectorId: "defense", currency: "KRW", business: "미사일과 레이더 같은 정밀 유도무기를 만들어요. 중동 수출 계약이 늘면서 주목받았어요." },
  { code: "035420", name: "NAVER", market: "KR", sectorId: "ai", currency: "KRW", business: "검색 광고와 쇼핑, 웹툰, 클라우드로 돈을 벌어요. 자체 AI 모델(하이퍼클로바X)을 키우고 있어요." },
  { code: "NVDA", name: "엔비디아", market: "US", exchange: "NAS", sectorId: "semi", currency: "USD", business: "AI 학습·추론에 쓰이는 GPU를 팔아요. 데이터센터 매출이 전체의 대부분이에요." },
  { code: "MSFT", name: "마이크로소프트", market: "US", exchange: "NAS", sectorId: "ai", currency: "USD", business: "윈도·오피스 구독과 클라우드(애저)로 돈을 벌어요. AI 서비스 확대가 클라우드 성장을 이끌어요." },
  { code: "GOOGL", name: "알파벳", market: "US", exchange: "NAS", sectorId: "ai", currency: "USD", business: "구글 검색 광고와 유튜브, 클라우드가 주 수입원이에요. AI 모델 제미나이를 서비스에 붙이고 있어요." },
];

export const DEFAULT_WATCHLIST = ["005930", "090430", "NVDA"];

/** 종목별 샘플 시세와 최근 등락 이유 (실제 시세 아님) */
export const SAMPLE_STOCK_QUOTES: Record<string, { price: number; changePct: number; why: string }> = {
  "005930": { price: 106800, changePct: -2.65, why: "외국인이 반도체 대형주를 나흘째 팔면서 지수보다 더 빠졌어요. 메모리 가격 전망이 바뀐 건 아니라서, 수급 문제인지 지켜볼 때예요." },
  "000660": { price: 584000, changePct: -0.85, why: "간밤 엔비디아가 약했지만 HBM 공급 계약 기대가 남아 있어 낙폭은 작았어요." },
  "090430": { price: 141200, changePct: 1.29, why: "연말 미국 온라인 판매가 좋았다는 집계가 나오면서 화장품주가 함께 올랐어요." },
  "192820": { price: 168500, changePct: 2.12, why: "인디 브랜드 수출 증가로 주문이 늘 거라는 기대가 이어지고 있어요." },
  "105560": { price: 112300, changePct: 0.41, why: "금리가 당분간 높게 유지될 거라는 전망에 은행주가 버티고 있어요." },
  "055550": { price: 68400, changePct: 0.29, why: "배당 기준일을 앞두고 배당을 노린 매수가 들어왔어요." },
  "009540": { price: 312500, changePct: 1.95, why: "LNG운반선 추가 수주 소식이 나오며 조선주가 강했어요." },
  "042660": { price: 98700, changePct: 2.48, why: "해외 잠수함 사업 기대와 상선 수주가 겹쳤어요." },
  "012450": { price: 1032000, changePct: 0.68, why: "유럽 국방 예산 증액 논의가 이어지며 소폭 올랐어요." },
  "079550": { price: 421500, changePct: -0.35, why: "최근 많이 오른 뒤 쉬어 가는 흐름이에요. 새 계약 소식은 없었어요." },
  "035420": { price: 248000, changePct: -0.4, why: "미국 기술주 약세 영향을 조금 받았어요." },
  NVDA: { price: 182.4, changePct: -1.62, why: "CPI를 앞두고 금리에 민감한 대형 기술주가 쉬어 갔어요." },
  MSFT: { price: 486.1, changePct: -0.52, why: "특별한 소식 없이 기술주 흐름을 따라갔어요." },
  GOOGL: { price: 214.8, changePct: 0.36, why: "클라우드 계약 확대 기대에 기술주 중에선 버텼어요." },
};

// ───────────────────────── 지수·지표 (샘플) ─────────────────────────

export const SAMPLE_MARKET = {
  kospi: { value: 4182.35, changePct: -0.42 },
  kosdaq: { value: 912.4, changePct: 0.18 },
  nasdaq: { value: 23410.55, changePct: -0.78 },
  sp500: { value: 6842.1, changePct: -0.31 },
  usdkrw: { value: 1452.3, changePct: 0.29, change: 4.2 },
  dollarIndex: { value: 121.84, changePct: 0.15 },
  vix: { value: 17.82, changePct: 4.6 },
  foreignNetBuy: -3240,
};

/** 기간별 지수 변화율 (샘플) */
export const SAMPLE_PERIOD_CHANGE: Record<Period, { kospi: number; kosdaq: number; nasdaq: number; sp500: number; usdkrw: number }> = {
  "1d": { kospi: -0.42, kosdaq: 0.18, nasdaq: -0.78, sp500: -0.31, usdkrw: 4.2 },
  "1w": { kospi: 1.12, kosdaq: 2.04, nasdaq: -1.35, sp500: -0.62, usdkrw: -6.8 },
  "1m": { kospi: 3.48, kosdaq: 4.9, nasdaq: 1.22, sp500: 1.8, usdkrw: 12.5 },
  "3m": { kospi: 9.65, kosdaq: 6.3, nasdaq: 5.4, sp500: 4.1, usdkrw: 31.0 },
};

/** 섹터 등락률 (샘플, %) — 기간별 */
export const SAMPLE_SECTOR_CHANGE: Record<Period, Record<string, number>> = {
  "1d": { ai: -0.9, semi: -1.95, beauty: 1.6, finance: 0.12, ship: 1.84, defense: 0.31 },
  "1w": { ai: -0.2, semi: -0.8, beauty: 3.1, finance: 1.5, ship: 4.2, defense: 1.9 },
  "1m": { ai: 2.4, semi: 1.1, beauty: 6.2, finance: 4.0, ship: 9.8, defense: 5.6 },
  "3m": { ai: 7.9, semi: 14.2, beauty: 3.5, finance: 11.6, ship: 21.4, defense: 12.8 },
};

export const SAMPLE_MACRO: MacroItem[] = [
  { id: "cpi", name: "미국 CPI", value: "2.8%", note: "전년 대비", nextEventId: "us-cpi-2027-01" },
  { id: "ppi", name: "미국 PPI", value: "2.5%", note: "전년 대비", nextEventId: "us-ppi-2027-01" },
  { id: "fedfunds", name: "미국 기준금리", value: "3.50%", note: "FOMC 상단", nextEventId: "fomc-2027-01" },
  { id: "bok", name: "한국 기준금리", value: "2.50%", note: "한국은행", nextEventId: "bok-2027-01" },
];

export const SAMPLE_NOTES = {
  us: "CPI 발표를 앞두고 금리에 민감한 대형 기술주가 쉬어 가며 나스닥이 더 많이 빠졌어요.",
  "0910": "개장 직후 외국인이 반도체를 팔고 조선·화장품을 사면서 섹터별로 엇갈렸어요.",
  "1200": "오전 내내 코스피는 약보합, 조선·화장품은 강세가 이어졌어요. 반도체 매도는 조금 줄었어요.",
  closing: "환율이 1,450원대로 오르자 외국인이 반도체를 중심으로 3천억 원어치를 팔았어요. 대신 수주 소식이 있던 조선과 연말 판매가 좋았던 화장품이 지수를 받쳤어요.",
};

// ───────────────────────── 분기별 섹터 수익률 (섹터 검토용 샘플) ─────────────────────────

export const SAMPLE_QUARTER_RETURNS: QuarterReturn[] = [
  ...[
    ["ai", 4.1, 2.2], ["semi", 12.5, 8.4], ["beauty", -3.2, -1.1], ["finance", 9.8, 6.0], ["ship", 18.2, 11.5], ["defense", 7.4, 5.2],
    ["battery", -6.5, -2.0], ["auto", 3.0, 1.8], ["telecom", 1.1, 0.4], ["power", 15.3, 10.2],
  ].flatMap(([id, q3, q4]) => [
    { sectorId: id as string, quarter: "2026-Q3", sectorPct: q3 as number, kospiPct: 5.6 },
    { sectorId: id as string, quarter: "2026-Q4", sectorPct: q4 as number, kospiPct: 3.9 },
  ]),
];

// ───────────────────────── 투자 캘린더 ─────────────────────────

const BLS_CPI = "https://www.bls.gov/schedule/news_release/cpi.htm";
const BLS_PPI = "https://www.bls.gov/schedule/news_release/ppi.htm";
const BLS_EMP = "https://www.bls.gov/schedule/news_release/empsit.htm";
const FED = "https://www.federalreserve.gov/newsevents/pressreleases/monetary20261112a.htm";
const BOK = "https://www.bok.or.kr/portal/singl/crncyPolicyDrcMtg/listYear.do?menuNo=200755";
const MOTIE = "https://www.motie.go.kr";
const CES = "https://www.ces.tech";
const GTC = "https://www.nvidia.com/gtc/";

/** 미국 서머타임(2027-03-14 ~ 2027-11-07) 기준, 미 동부 08:30 발표의 한국 시각 */
function usMorningKst(date: string) {
  return date >= "2027-03-14" && date < "2027-11-07" ? "21:30" : "22:30";
}

const cpiDates = ["2027-01-13", "2027-02-11", "2027-03-10", "2027-04-13", "2027-05-12", "2027-06-10", "2027-07-14", "2027-08-11", "2027-09-14", "2027-10-14", "2027-11-10", "2027-12-10"];
const ppiDates = ["2027-01-14", "2027-02-12", "2027-03-12", "2027-04-14", "2027-05-13", "2027-06-11", "2027-07-15", "2027-08-10", "2027-09-10", "2027-10-15", "2027-11-12", "2027-12-15"];
const nfpDates = ["2027-01-08", "2027-02-05", "2027-03-05", "2027-04-02", "2027-05-07", "2027-06-04", "2027-07-02", "2027-08-06", "2027-09-03", "2027-10-08", "2027-11-05", "2027-12-03"];
// FOMC 결정 발표: 미 동부 14:00 → 한국은 다음 날 새벽. 10월 26~27일 회의는 정책 결정 없음(전략 논의).
const fomcDates: [string, string, string][] = [
  ["2027-01-27", "2027-01-28", "04:00"],
  ["2027-03-17", "2027-03-18", "03:00"],
  ["2027-04-28", "2027-04-29", "03:00"],
  ["2027-06-09", "2027-06-10", "03:00"],
  ["2027-07-28", "2027-07-29", "03:00"],
  ["2027-09-15", "2027-09-16", "03:00"],
  ["2027-11-17", "2027-11-18", "04:00"],
];
// 한국은행: 1월 14일은 보도로만 확인, 나머지는 2차 자료 → 모두 "날짜 확인 필요"
const bokDates = ["2027-01-14", "2027-02-25", "2027-04-09", "2027-05-27", "2027-07-15", "2027-08-26", "2027-10-15", "2027-11-25"];

const monthName = (d: string) => `${Number(d.slice(5, 7))}월`;
const prevMonth = (d: string) => {
  const m = Number(d.slice(5, 7)) - 1;
  return m === 0 ? "12월" : `${m}월`;
};

export const CALENDAR_EVENTS: CalendarEvent[] = [
  // 시장 휴장 (참고용)
  { id: "holiday-2026-12-25", seriesKey: "holiday-xmas", title: "크리스마스 · 한국·미국 휴장", kind: "market", country: "미국·한국", date: "2026-12-25", dateStatus: "confirmed", sectors: [], why: "한국과 미국 증시가 모두 쉬어요. 이날은 브리핑도 쉬어요.", sourceUrl: "https://www.nyse.com/markets/hours-calendars" },
  { id: "holiday-2026-12-31", seriesKey: "holiday-krx-yearend", title: "한국 증시 연말 휴장", kind: "market", country: "한국", date: "2026-12-31", dateStatus: "confirmed", sectors: [], why: "한국거래소는 매년 12월 31일에 쉬어요. 새해 첫 거래일(1월 4일)은 10시에 개장해요.", sourceUrl: "https://global.krx.co.kr" },

  // 미국 CPI
  ...cpiDates.map<CalendarEvent>((d) => ({
    id: `us-cpi-${d.slice(0, 7)}`,
    seriesKey: "us-cpi",
    title: "미국 CPI(소비자물가)",
    kind: "indicator",
    country: "미국",
    date: d,
    timeKst: usMorningKst(d),
    dateStatus: "confirmed",
    dateNote: `${prevMonth(d)} 물가 발표`,
    sectors: ["ai", "semi"],
    why: "물가가 예상보다 높으면 금리 인하 기대가 줄어 기술주가 약해지기 쉬워요. 낮으면 반대예요.",
    prepare: "발표 전날 미국 기술주 흐름과 달러 방향을 같이 보세요.",
    sourceUrl: BLS_CPI,
  })),
  // 미국 PPI
  ...ppiDates.map<CalendarEvent>((d) => ({
    id: `us-ppi-${d.slice(0, 7)}`,
    seriesKey: "us-ppi",
    title: "미국 PPI(생산자물가)",
    kind: "indicator",
    country: "미국",
    date: d,
    timeKst: usMorningKst(d),
    dateStatus: "confirmed",
    dateNote: `${prevMonth(d)} 생산자물가 발표`,
    sectors: ["ai", "semi", "finance"],
    why: "기업이 받는 가격이 오르면 몇 달 뒤 소비자물가도 오를 수 있어요. 물가 방향과 금리 기대를 미리 보여 줘요.",
    sourceUrl: BLS_PPI,
  })),
  // 미국 고용
  ...nfpDates.map<CalendarEvent>((d) => ({
    id: `us-nfp-${d.slice(0, 7)}`,
    seriesKey: "us-nfp",
    title: "미국 비농업 고용",
    kind: "indicator",
    country: "미국",
    date: d,
    timeKst: usMorningKst(d),
    dateStatus: "confirmed",
    dateNote: `${prevMonth(d)} 고용 발표`,
    sectors: ["ai", "semi", "finance"],
    why: "일자리가 너무 많이 늘면 금리 인하가 늦어질 수 있고, 너무 적으면 경기 걱정이 커져요. 시장 전체가 반응해요.",
    sourceUrl: BLS_EMP,
  })),
  // FOMC
  ...fomcDates.map<CalendarEvent>(([us, kst, t]) => ({
    id: `fomc-${us.slice(0, 7)}`,
    seriesKey: "fomc",
    title: "FOMC 금리 결정",
    kind: "indicator",
    country: "미국",
    date: kst,
    timeKst: t,
    dateStatus: "confirmed",
    dateNote: `미국 시각 ${monthName(us)} ${Number(us.slice(8))}일 오후 2시 발표`,
    sectors: ["ai", "semi", "finance"],
    why: "미국 기준금리를 정해요. 금리와 함께 앞으로의 방향(점도표·기자회견)이 시장 전체와 환율을 움직여요.",
    prepare: "발표 전 며칠은 관망이 많아요. 결정보다 '앞으로의 말'에 반응하는 경우가 많아요.",
    sourceUrl: FED,
  })),
  // 한국은행
  ...bokDates.map<CalendarEvent>((d) => ({
    id: `bok-${d.slice(0, 7)}`,
    seriesKey: "bok",
    title: "한국은행 금리 결정",
    kind: "indicator",
    country: "한국",
    date: d,
    timeKst: "10:00",
    dateStatus: "unconfirmed",
    dateNote: d === "2027-01-14" ? "1월 14일은 보도로 확인, 한국은행 공식 일정표 확인 필요" : "2차 자료 기준, 한국은행 공식 일정표 확인 필요",
    sectors: ["finance"],
    why: "한국 기준금리가 바뀌면 은행 이자 마진과 내수, 원달러 환율이 영향을 받아요.",
    sourceUrl: BOK,
  })),
  // 한국 수출입 동향 (매월 1일 무렵 산업통상자원부)
  ...Array.from({ length: 12 }, (_, i) => {
    const d = `2027-${String(i + 1).padStart(2, "0")}-01`;
    return {
      id: `kr-export-${d.slice(0, 7)}`,
      seriesKey: "kr-export",
      title: "한국 수출입 동향",
      kind: "indicator",
      country: "한국",
      date: d,
      timeKst: "09:00",
      dateStatus: "unconfirmed",
      dateNote: "매월 1일 무렵 발표, 날짜 확인 필요",
      sectors: ["semi", "beauty", "ship"],
      why: "반도체·화장품·선박 수출 숫자가 나와요. 수출주의 실적을 가장 먼저 엿볼 수 있어요.",
      sourceUrl: MOTIE,
    } satisfies CalendarEvent;
  }),
  // 실적 시즌 (대략적인 시기만, 날짜 확인 필요)
  { id: "earn-kr-2027-01", seriesKey: "earn-kr", title: "삼성전자 4분기 잠정실적", kind: "indicator", country: "한국", date: "2027-01-07", dateStatus: "unconfirmed", dateNote: "보통 1월 첫째 주, 날짜 확인 필요", sectors: ["semi"], why: "한국 실적 시즌의 첫 신호예요. 반도체 업황을 숫자로 처음 확인해요." },
  { id: "earn-us-2027-01", seriesKey: "earn-us", title: "미국 4분기 실적 시즌 시작", kind: "indicator", country: "미국", date: "2027-01-14", dateStatus: "unconfirmed", dateNote: "보통 1월 중순 대형 은행부터, 날짜 확인 필요", sectors: ["ai", "semi", "finance"], why: "빅테크와 엔비디아 실적이 이어서 나와요. AI 투자 흐름을 확인하는 시기예요." },
  { id: "earn-kr-2027-04", seriesKey: "earn-kr", title: "삼성전자 1분기 잠정실적", kind: "indicator", country: "한국", date: "2027-04-07", dateStatus: "unconfirmed", dateNote: "보통 4월 첫째 주, 날짜 확인 필요", sectors: ["semi"], why: "1분기 반도체 업황을 처음 숫자로 확인해요." },
  { id: "earn-kr-2027-07", seriesKey: "earn-kr", title: "삼성전자 2분기 잠정실적", kind: "indicator", country: "한국", date: "2027-07-07", dateStatus: "unconfirmed", dateNote: "보통 7월 첫째 주, 날짜 확인 필요", sectors: ["semi"], why: "2분기 반도체 업황을 처음 숫자로 확인해요." },
  { id: "earn-kr-2027-10", seriesKey: "earn-kr", title: "삼성전자 3분기 잠정실적", kind: "indicator", country: "한국", date: "2027-10-07", dateStatus: "unconfirmed", dateNote: "보통 10월 첫째 주, 날짜 확인 필요", sectors: ["semi"], why: "3분기 반도체 업황을 처음 숫자로 확인해요." },

  // 산업 이벤트
  { id: "ces-2027", seriesKey: "ces", title: "CES 2027", kind: "industry", country: "미국", date: "2027-01-06", endDate: "2027-01-09", dateStatus: "confirmed", dateNote: "라스베이거스, 현지 1월 6~9일", sectors: ["ai", "semi"], why: "세계 최대 IT 전시회예요. 로봇·AI·전장 신기술이 공개되며 관련주 기대가 붙어요.", prepare: "12월부터 IT·로봇·전장 관련주를 미리 보세요. 행사 당일엔 '소문에 사서 뉴스에 판다'는 흐름도 자주 나와요.", sourceUrl: CES },
  { id: "gtc-2027", seriesKey: "gtc", title: "엔비디아 GTC 2027", kind: "industry", country: "미국", date: "2027-03-15", endDate: "2027-03-18", dateStatus: "confirmed", dateNote: "새너제이, 기조연설 3월 15일(현지)", sectors: ["semi", "ai"], why: "엔비디아가 새 AI 칩과 로드맵을 발표해요. HBM을 공급하는 한국 반도체주도 함께 움직여요.", prepare: "2월부터 반도체·AI 관련주를 미리 보세요.", sourceUrl: GTC },
  { id: "apple-2027", seriesKey: "apple", title: "애플 신제품 발표", kind: "industry", country: "미국", date: "2027-09-08", dateStatus: "unconfirmed", dateNote: "보통 9월 초·중순, 애플 공식 발표 전 날짜 확인 필요", sectors: ["semi", "ai"], why: "아이폰 새 모델에 들어가는 부품(카메라 모듈·기판·디스플레이)을 만드는 한국 회사가 많아요.", prepare: "8월부터 스마트폰 부품주를 보세요.", sourceUrl: "https://www.apple.com/newsroom/" },
  { id: "singles-2027", seriesKey: "singles", title: "광군제(중국 11·11 쇼핑 축제)", kind: "industry", country: "중국", date: "2027-11-11", dateStatus: "confirmed", dateNote: "매년 11월 11일", sectors: ["beauty"], why: "중국 최대 온라인 쇼핑 행사예요. 한국 화장품의 중국 판매 성적을 가늠할 수 있어요.", prepare: "10월부터 화장품·소비재를 미리 보세요." },
  { id: "bf-2027", seriesKey: "black-friday", title: "블랙 프라이데이", kind: "industry", country: "미국", date: "2027-11-26", dateStatus: "confirmed", dateNote: "미국 추수감사절(11월 넷째 목요일) 다음 날", sectors: ["beauty"], why: "미국 연말 쇼핑 시즌의 시작이에요. 미국에서 잘 팔리는 한국 화장품·유통주에 영향을 줘요.", prepare: "10월부터 화장품·유통주를 미리 보세요." },
];

// ───────────────────────── 지난 기록 (샘플) ─────────────────────────
// 실제 기록은 매일 17:00 회고 때 자동으로 쌓인다. 아래는 화면 확인용 샘플.

export const SAMPLE_RECORDS: CalendarRecord[] = [
  { id: "rec-fomc-2025-12", eventId: "fomc-2025-12", seriesKey: "fomc", eventTitle: "FOMC 금리 결정", date: "2025-12-11", result: "금리 0.25%p 인하, 내년 인하 속도는 느려질 수 있다는 신호", kospiPct: -0.6, nasdaqPct: 0.3, sectorMoves: [{ sectorId: "finance", relPct: 0.8 }, { sectorId: "semi", relPct: -1.2 }, { sectorId: "ai", relPct: -0.4 }], memo: "결정 자체보다 '내년엔 천천히'라는 말에 반응했어요. 발표 다음 날 반도체가 코스피보다 1%p 넘게 약했어요.", isSample: true },
  { id: "rec-xmas-2025-12", eventId: "holiday-2025-12-25", seriesKey: "holiday-xmas", eventTitle: "연말 휴장 주간", date: "2025-12-24", result: "거래량이 평소의 60% 수준", kospiPct: 0.4, sectorMoves: [{ sectorId: "finance", relPct: 1.1 }, { sectorId: "beauty", relPct: 0.6 }], memo: "연말엔 거래가 적어서 작은 매매에도 지수가 흔들렸어요. 배당 기준일을 앞둔 금융주가 강했어요.", isSample: true },
  { id: "rec-ces-2026", eventId: "ces-2026", seriesKey: "ces", eventTitle: "CES 2026", date: "2026-01-06", result: "휴머노이드 로봇과 온디바이스 AI가 화제", kospiPct: 1.1, nasdaqPct: 0.6, sectorMoves: [{ sectorId: "ai", relPct: 2.4 }, { sectorId: "semi", relPct: 0.9 }], memo: "행사 전 2주 동안 로봇주가 먼저 올랐고, 개막 뒤에는 오히려 차익 실현이 나왔어요.", isSample: true },
  { id: "rec-nfp-2026-01", eventId: "us-nfp-2026-01", seriesKey: "us-nfp", eventTitle: "미국 비농업 고용", date: "2026-01-09", result: "예상보다 많이 늘어남", kospiPct: -0.3, nasdaqPct: -0.5, sectorMoves: [{ sectorId: "ai", relPct: -0.6 }, { sectorId: "finance", relPct: 0.5 }], memo: "고용이 좋아 금리 인하가 늦어질 거란 해석에 기술주가 약했어요.", isSample: true },
  { id: "rec-cpi-2026-01", eventId: "us-cpi-2026-01", seriesKey: "us-cpi", eventTitle: "미국 CPI(소비자물가)", date: "2026-01-13", result: "예상과 같음", kospiPct: 0.8, nasdaqPct: 0.9, sectorMoves: [{ sectorId: "semi", relPct: 1.3 }, { sectorId: "ai", relPct: 0.7 }], memo: "예상과 같자 안도감에 기술주가 반등했어요. '예상과 같음'도 불확실성이 사라져 호재가 될 수 있어요.", isSample: true },
  { id: "rec-bok-2026-01", eventId: "bok-2026-01", seriesKey: "bok", eventTitle: "한국은행 금리 결정", date: "2026-01-15", result: "동결", kospiPct: 0.2, sectorMoves: [{ sectorId: "finance", relPct: 0.6 }], memo: "동결이 예상대로라 시장 반응은 작았어요. 은행주가 조금 강했어요.", isSample: true },
  { id: "rec-export-2026-02", eventId: "kr-export-2026-02", seriesKey: "kr-export", eventTitle: "한국 수출입 동향", date: "2026-02-02", result: "반도체 수출 전년 대비 큰 폭 증가", kospiPct: 1.4, sectorMoves: [{ sectorId: "semi", relPct: 2.1 }, { sectorId: "ship", relPct: 0.4 }], memo: "반도체 수출 숫자가 좋아 그날 반도체가 코스피보다 2%p 강했어요.", isSample: true },
  { id: "rec-gtc-2026", eventId: "gtc-2026", seriesKey: "gtc", eventTitle: "엔비디아 GTC 2026", date: "2026-03-17", result: "차세대 GPU 로드맵 공개", kospiPct: 0.3, nasdaqPct: -0.4, sectorMoves: [{ sectorId: "semi", relPct: 1.5 }, { sectorId: "ai", relPct: 0.2 }], memo: "엔비디아 주가는 빠졌지만 HBM 공급 기대로 SK하이닉스가 강했어요.", isSample: true },
  { id: "rec-singles-2026", eventId: "singles-2026", seriesKey: "singles", eventTitle: "광군제", date: "2026-11-11", result: "한국 화장품 판매 순위 예년 수준", kospiPct: -0.2, sectorMoves: [{ sectorId: "beauty", relPct: -0.9 }], memo: "기대가 10월에 이미 주가에 반영돼서, 당일엔 오히려 약했어요.", isSample: true },
  { id: "rec-bf-2026", eventId: "bf-2026", seriesKey: "black-friday", eventTitle: "블랙 프라이데이", date: "2026-11-27", result: "미국 온라인 판매 증가, 한국 화장품 상위권", kospiPct: 0.5, sectorMoves: [{ sectorId: "beauty", relPct: 1.8 }], memo: "아마존 판매 순위 소식에 화장품주가 이틀 동안 강했어요.", isSample: true },
];

// ───────────────────────── 뉴스 후보 (샘플) ─────────────────────────
// 실제 뉴스 수집 출처는 아직 정하지 않았다. 선정 규칙(lib/brief/news.ts)은 이 후보에 그대로 적용된다.

export const SAMPLE_NEWS: NewsItem[] = [
  { id: "n1", sectorId: "semi", source: "샘플 뉴스", publishedAt: "06:40", title: "미국 CPI 발표 앞두고 반도체 대형주 외국인 매도 지속", impact: "삼성전자는 수급 부담, CPI가 예상보다 낮으면 반등 계기가 될 수 있어요.", url: BLS_CPI, storyKey: "cpi-semi", hasHardFact: true, relatedEventId: "us-cpi-2027-01", stockCodes: ["005930"] },
  { id: "n2", sectorId: "ship", source: "샘플 뉴스", publishedAt: "06:10", title: "국내 조선사, LNG운반선 4척 추가 수주 공시", impact: "조선 섹터 수주 잔고가 늘어 2~3년 뒤 실적에 반영돼요.", url: "https://dart.fss.or.kr", storyKey: "ship-order", hasHardFact: true },
  { id: "n3", sectorId: "beauty", source: "샘플 뉴스", publishedAt: "05:50", title: "연말 미국 온라인 판매에서 한국 화장품 순위 상승 집계", impact: "아모레퍼시픽 등 미국 판매 비중이 큰 종목에 우호적이에요.", url: "https://www.motie.go.kr", storyKey: "beauty-us", hasHardFact: true, stockCodes: ["090430"] },
  { id: "n4", sectorId: "semi", source: "샘플 뉴스", publishedAt: "05:30", title: "반도체 업황 내년 상반기 둔화 가능성, 증권가 전망 엇갈려", impact: "전망 기사라 숫자 근거가 약해요. 참고만 하세요.", url: "https://www.motie.go.kr", storyKey: "semi-outlook", hasHardFact: false },
  { id: "n5", sectorId: "ai", source: "샘플 뉴스", publishedAt: "07:00", title: "CES 2027 개막 2주 앞, 로봇·온디바이스 AI 전시 예고", impact: "작년엔 행사 전 2주 동안 로봇주가 먼저 움직였어요.", url: CES, storyKey: "ces-preview", hasHardFact: false, relatedEventId: "ces-2027" },
  { id: "n6", sectorId: "ship", source: "샘플 뉴스", publishedAt: "05:20", title: "조선사 LNG선 수주 공시 이어져", impact: "같은 사건을 다룬 다른 기사예요.", url: "https://dart.fss.or.kr", storyKey: "ship-order", hasHardFact: true },
  { id: "n7", sectorId: "finance", source: "샘플 뉴스", publishedAt: "06:30", title: "은행권, 연말 배당 기준일 앞두고 주주환원 계획 발표", impact: "배당 기준일 전후로 금융주의 단기 흐름이 바뀔 수 있어요.", url: "https://dart.fss.or.kr", storyKey: "bank-dividend", hasHardFact: true },
  { id: "n8", sectorId: "defense", source: "샘플 뉴스", publishedAt: "04:50", title: "유럽 각국 국방 예산 증액안 의회 통과", impact: "K9·천무 등 수출 협상 중인 방산주에 우호적일 수 있어요.", url: "https://www.nato.int", storyKey: "eu-defense", hasHardFact: true },
];

// ───────────────────────── 목표 (샘플) ─────────────────────────

export const SAMPLE_GOAL: GoalState = {
  startedOn: "2026-07-01",
  initialPrincipal: 10_000_000,
  milestones: [100_000, 500_000, 1_000_000, 3_000_000],
  deposits: [
    { month: "2026-08", amount: 500_000 },
    { month: "2026-09", amount: 300_000 },
    { month: "2026-10", amount: 1_000_000 },
    { month: "2026-11", amount: 400_000 },
    { month: "2026-12", amount: 700_000 },
  ],
  profits: [
    { month: "2026-07", amount: 42_000 },
    { month: "2026-08", amount: -18_000 },
    { month: "2026-09", amount: 65_000 },
    { month: "2026-10", amount: 91_000 },
    { month: "2026-11", amount: 38_000 },
    { month: "2026-12", amount: 76_000 },
  ],
  todayProfit: 12_000,
};

// ───────────────────────── 한국 휴장일 ─────────────────────────
// 2027년은 공휴일 규칙으로 계산한 값. KIS 키가 있으면 KIS '국내휴장일조회'를 먼저 쓰고, 없을 때 이 목록을 쓴다.
// 한국거래소 공지(매년 12월 발표)로 다시 확인해야 한다.

export const KRX_HOLIDAYS: string[] = [
  "2026-12-25", "2026-12-31",
  "2027-01-01",
  "2027-02-08", "2027-02-09", // 설날 연휴(2/6~2/8) + 대체공휴일 — 확인 필요
  "2027-03-01",
  "2027-05-05", "2027-05-13", // 어린이날, 부처님오신날 — 확인 필요
  "2027-08-16", // 광복절(일) 대체공휴일 — 확인 필요
  "2027-09-14", "2027-09-15", "2027-09-16", // 추석 연휴 — 확인 필요
  "2027-10-04", "2027-10-11", // 개천절·한글날 대체공휴일 — 확인 필요
  "2027-12-27", // 크리스마스(토) 대체공휴일 — 확인 필요
  "2027-12-31",
];
