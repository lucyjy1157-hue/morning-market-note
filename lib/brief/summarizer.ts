import "server-only";

/**
 * AI 요약 자리.
 * 지금은 규칙 기반 문장만 쓰고 이 함수는 null 을 돌려준다.
 * 나중에 AI 요약을 붙일 때 AI_SUMMARY_PROVIDER 를 설정하고 아래 구현만 채우면
 * 브리핑 화면의 "오늘의 한 줄" 아래에 요약이 붙는다. 화면·규칙 코드는 바꿀 필요 없다.
 */
export interface SummaryInput {
  slot: "0730" | "0910" | "1200" | "1700";
  headline: string;
  reasons: string;
}

export async function summarize(input: SummaryInput): Promise<string | null> {
  if (!process.env.AI_SUMMARY_PROVIDER) return null;
  // TODO: 선택한 AI 제공자 호출. 매수·매도 권유처럼 읽히지 않도록 프롬프트에 원칙을 넣을 것.
  void input;
  return null;
}
