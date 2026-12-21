// 한국 시간(KST) 기준 날짜 도우미. 서버(Vercel)는 UTC 로 돌기 때문에 항상 여기서 변환한다.

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

export function kstNow(): Date {
  const now = new Date();
  return new Date(now.getTime() + 9 * 60 * 60 * 1000 + now.getTimezoneOffset() * 60 * 1000);
}

export function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKst(): string {
  return ymd(kstNow());
}

export function parseYmd(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseYmd(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseYmd(b).getTime() - parseYmd(a).getTime()) / 86_400_000);
}

export function weekdayName(s: string): string {
  return WEEKDAYS[parseYmd(s).getDay()];
}

/** "12월 22일 화요일" */
export function koreanDate(s: string): string {
  const d = parseYmd(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAYS[d.getDay()]}요일`;
}

/** "12월 22일" */
export function koreanMonthDay(s: string): string {
  const d = parseYmd(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

/** 오늘·내일·요일 같은 상대 표현 */
export function relativeDay(target: string, today: string): string {
  const n = diffDays(today, target);
  if (n === 0) return "오늘";
  if (n === 1) return "내일";
  if (n > 1 && n < 7) return `${weekdayName(target)}요일`;
  return koreanMonthDay(target);
}

export function isWeekend(s: string): boolean {
  const day = parseYmd(s).getDay();
  return day === 0 || day === 6;
}

export function hhmmKst(): string {
  const d = kstNow();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
