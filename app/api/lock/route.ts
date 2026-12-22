import { NextResponse } from "next/server";
import { LOCK_COOKIE, LOCK_DAYS, issueToken, passwordMatches, safeNext } from "@/lib/lock";

// 서버 인스턴스마다 따로 세는 간단한 제한. 긴 비밀번호와 함께 쓰는 보조 장치다.
const WINDOW = 10 * 60_000;
const MAX_FAILS = 10;
const fails = new Map<string, { n: number; until: number }>();

export async function POST(req: Request) {
  const form = await req.formData();
  const to = (path: string) => NextResponse.redirect(new URL(path, req.url), 303);

  if (form.get("intent") === "lock") {
    const res = to("/lock");
    res.cookies.delete(LOCK_COOKIE);
    return res;
  }

  const next = safeNext(form.get("next"));
  const back = (error: string) => to(`/lock?error=${error}&next=${encodeURIComponent(next)}`);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  for (const [k, v] of fails) if (v.until < now) fails.delete(k);
  const seen = fails.get(ip);
  if (seen && seen.n >= MAX_FAILS) return back("many");

  if (!passwordMatches(String(form.get("password") ?? ""))) {
    fails.set(ip, { n: (seen?.n ?? 0) + 1, until: seen?.until ?? now + WINDOW });
    await new Promise((r) => setTimeout(r, 700));
    return back("wrong");
  }
  fails.delete(ip);
  const res = to(next);
  res.cookies.set(LOCK_COOKIE, issueToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(req.url).protocol === "https:",
    maxAge: LOCK_DAYS * 86_400,
    path: "/",
  });
  return res;
}
