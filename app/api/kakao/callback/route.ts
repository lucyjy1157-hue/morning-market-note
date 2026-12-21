import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { exchangeKakaoCode } from "@/lib/notify/kakao";
import { getStore } from "@/lib/store";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("kakao_state")?.value;
  jar.delete("kakao_state");
  let msg = "카카오톡이 연결됐어요. 브리핑 요약을 '나와의 채팅'으로 보내 드려요.";
  if (!code || !state || state !== expected) msg = "카카오 연결을 확인하지 못했어요. 다시 시도해 주세요.";
  else {
    try {
      await exchangeKakaoCode(code);
      await getStore().saveSettings({ kakaoEnabled: true });
    } catch {
      msg = "카카오 토큰을 받지 못했어요. Redirect URI 설정을 확인해 주세요.";
    }
  }
  return NextResponse.redirect(new URL(`/settings?kakao=${encodeURIComponent(msg)}#notify`, req.url));
}
