import { createHash, createHmac, timingSafeEqual } from "crypto";

/**
 * 앱 전체 비밀번호 잠금. 비밀번호는 환경 변수 APP_PASSWORD 에서만 읽는다.
 * 로그인(사용자별 계정)을 붙이기 전까지 쓰는 한 사람용 잠금이다.
 */
export const LOCK_COOKIE = "mmn_unlock";
export const LOCK_DAYS = 90;
export const MIN_PASSWORD = 10;

const password = () => process.env.APP_PASSWORD ?? "";

/**
 * off   : 내 컴퓨터에서 비밀번호 없이 실행 → 잠금 없음
 * unset : 배포했는데 비밀번호가 없거나 너무 짧음 → 아무도 못 들어감(안전한 쪽)
 * on    : 비밀번호로 잠김
 */
export function lockMode(): "off" | "unset" | "on" {
  if (password().length >= MIN_PASSWORD) return "on";
  return password() || process.env.VERCEL ? "unset" : "off";
}

const sha = (s: string) => createHash("sha256").update(s).digest();
const sign = (exp: string) => createHmac("sha256", password()).update(`mmn-unlock:${exp}`).digest("hex");

export const passwordMatches = (input: string) => lockMode() === "on" && timingSafeEqual(sha(input), sha(password()));

export function issueToken(): string {
  const exp = String(Date.now() + LOCK_DAYS * 86_400_000);
  return `${exp}.${sign(exp)}`;
}

/** 비밀번호를 바꾸면 서명이 달라져서 예전에 연 기기는 모두 다시 잠긴다. */
export function tokenValid(token: string | undefined): boolean {
  if (lockMode() !== "on" || !token) return false;
  const [exp, sig] = token.split(".");
  if (!/^\d+$/.test(exp) || !sig || Number(exp) < Date.now()) return false;
  return timingSafeEqual(sha(sig), sha(sign(exp)));
}

/** 앱 안쪽 주소만 허용 (다른 사이트로 보내는 링크 방지) */
export function safeNext(next: unknown): string {
  if (typeof next !== "string") return "/";
  try {
    const base = "http://app.invalid";
    const u = new URL(next, base);
    return next.startsWith("/") && u.origin === base && !u.pathname.startsWith("//") ? u.pathname + u.search : "/";
  } catch {
    return "/";
  }
}
