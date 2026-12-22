import { NextResponse } from "next/server";
import { pushConfigured, sendPushToAll } from "@/lib/notify/push";

export async function POST(req: Request) {
  let msg = "VAPID 키가 없어요";
  if (pushConfigured()) {
    const r = await sendPushToAll({ title: "아침 시장 노트", body: "테스트 알림이에요. 브리핑 시간마다 이렇게 알려 드려요.", url: "/note" });
    msg = r.sent ? `${r.sent}개 기기로 보냈어요` : "구독한 기기가 없어요. 먼저 '브리핑 알림 켜기'를 눌러 주세요";
  }
  return NextResponse.redirect(new URL(`/settings?push=${encodeURIComponent(msg)}#notify`, req.url), 303);
}
