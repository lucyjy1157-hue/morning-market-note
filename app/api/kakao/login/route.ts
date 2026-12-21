import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { kakaoAuthorizeUrl, kakaoConfigured } from "@/lib/notify/kakao";

export async function GET(req: Request) {
  if (!kakaoConfigured()) {
    return NextResponse.redirect(new URL(`/settings?kakao=${encodeURIComponent("카카오 앱 키가 아직 없어요. 아래 안내대로 .env.local 에 넣어 주세요.")}#notify`, req.url));
  }
  const state = crypto.randomUUID();
  (await cookies()).set("kakao_state", state, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600, path: "/" });
  return NextResponse.redirect(kakaoAuthorizeUrl(state));
}
