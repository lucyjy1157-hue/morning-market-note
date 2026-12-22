// 문장 템플릿 도우미

/** 받침에 따라 조사 고르기: josa("CPI", "을", "를") */
export function josa(word: string, withBatchim: string, without: string): string {
  const last = word.trim().replace(/[)\]）」』]+$/, "").slice(-1);
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 > 0 ? withBatchim : without;
  // 영문·숫자: 대략적인 발음 기준 (L, M, N, R 등은 받침 있음)
  if (/[0-9]/.test(last)) return "013678".includes(last) ? withBatchim : without;
  return /[lmnrLMN]/.test(last) ? withBatchim : without;
}

export const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;

/** 1,000만 원 · 76만 원 · 12,000원 */
export function manwon(n: number, signed = false): string {
  const sign = signed ? (n > 0 ? "+" : n < 0 ? "−" : "") : n < 0 ? "−" : "";
  const a = Math.abs(n);
  if (a >= 100_000_000) {
    const man = Math.round(a / 10_000);
    const rest = man % 10_000;
    return `${sign}${Math.floor(man / 10_000).toLocaleString("ko-KR")}억${rest ? ` ${rest.toLocaleString("ko-KR")}만` : ""} 원`;
  }
  if (a >= 10_000) {
    const man = a / 10_000;
    const s = Number.isInteger(man) ? man.toLocaleString("ko-KR") : man.toLocaleString("ko-KR", { maximumFractionDigits: 1 });
    return `${sign}${s}만 원`;
  }
  return `${sign}${a.toLocaleString("ko-KR")}원`;
}

export const signedPct = (n: number, d = 2) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(d)}%`;
export const signedPp = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${Math.abs(n).toFixed(1)}%p`;
export const fmt = (n: number, d = 2) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

export function priceText(price: number, currency: "KRW" | "USD") {
  return currency === "KRW" ? `${Math.round(price).toLocaleString("ko-KR")}원` : `$${fmt(price)}`;
}
