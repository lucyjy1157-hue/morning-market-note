import { NextResponse, type NextRequest } from "next/server";
import { LOCK_COOKIE, lockMode, tokenValid } from "@/lib/lock";

/** 잠금 없이 열어 두는 주소: 잠금 화면, 자체 비밀 값으로 막는 크론, 개인 정보가 없는 설치용 파일 */
const OPEN = new Set([
  "/lock",
  "/api/lock",
  "/api/cron/brief",
  "/api/cron/sector-review",
  "/manifest.webmanifest",
  "/sw.js",
  "/offline.html",
  "/icon",
  "/apple-icon",
  "/icons/192",
  "/icons/512",
  "/icons/512-maskable",
]);

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (lockMode() === "off" || OPEN.has(pathname) || tokenValid(req.cookies.get(LOCK_COOKIE)?.value)) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ ok: false, error: "locked" }, { status: 401 });
  const url = new URL("/lock", req.url);
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url, 303);
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
