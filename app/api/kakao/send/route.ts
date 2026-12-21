import { NextResponse } from "next/server";
import { briefSummary } from "@/lib/brief/compose";
import { sendKakaoMemo } from "@/lib/notify/kakao";
import { hhmmKst } from "@/lib/time";

/** 설정 화면의 '지금 브리핑 요약 보내기' */
export async function POST(req: Request) {
  const t = hhmmKst();
  const slot = t < "09:10" ? "0730" : t < "12:00" ? "0910" : t < "17:00" ? "1200" : "1700";
  const s = await briefSummary(slot);
  const r = await sendKakaoMemo(`[${s.title}]\n${s.body}\n\n정보 제공용이며 매수·매도 권유가 아니에요.`, s.url);
  const msg = r.ok ? "카카오톡으로 보냈어요." : `보내지 못했어요: ${r.reason}`;
  return NextResponse.redirect(new URL(`/settings?kakao=${encodeURIComponent(msg)}#notify`, req.url), 303);
}
