import "server-only";
import { kisConfigured, kisIsKrxOpen } from "./data/kis";
import { KRX_HOLIDAYS } from "./sample-data";
import { isWeekend } from "./time";

/** 한국 증시 개장일인지. KIS 휴장일 조회를 먼저 쓰고, 안 되면 내장 휴장일 목록을 쓴다. */
export async function isKrxOpen(date: string): Promise<{ open: boolean; source: string }> {
  if (isWeekend(date)) return { open: false, source: "주말" };
  if (kisConfigured()) {
    const r = await kisIsKrxOpen(date);
    if (r !== null) return { open: r, source: "KIS 휴장일 조회" };
  }
  return { open: !KRX_HOLIDAYS.includes(date), source: "내장 휴장일 목록" };
}
