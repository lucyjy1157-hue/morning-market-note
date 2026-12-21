import { NextResponse } from "next/server";
import { briefSummary } from "@/lib/brief/compose";
import { saveTodayReactions } from "@/lib/brief/record";
import { isKrxOpen } from "@/lib/market-hours";
import { sendKakaoMemo } from "@/lib/notify/kakao";
import { sendPushToAll } from "@/lib/notify/push";
import { getStore } from "@/lib/store";
import { todayKst } from "@/lib/time";
import type { BriefSlot } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Vercel Cron 이 평일 07:30 · 09:10 · 12:00 · 17:00(한국 시간)에 호출한다 (vercel.json).
 * 한국 휴장일이면 건너뛴다. 브리핑을 만들고 → 저장 → 웹 푸시·카카오로 알린다.
 * 17:00 회고 뒤에는 오늘 일정의 시장 반응을 캘린더 기록에 자동 저장한다.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  if (!secret && process.env.VERCEL_ENV === "production") {
    return NextResponse.json({ ok: false, error: "CRON_SECRET 이 필요해요" }, { status: 500 });
  }
  const url = new URL(req.url);
  const slot = url.searchParams.get("slot") as BriefSlot | null;
  if (!slot || !["0730", "0910", "1200", "1700"].includes(slot)) {
    return NextResponse.json({ ok: false, error: "slot 이 필요해요" }, { status: 400 });
  }
  // 개발 중 시험용: ?date=YYYY-MM-DD (운영 환경에서는 무시)
  const override = url.searchParams.get("date");
  const date = process.env.NODE_ENV !== "production" && override && /^\d{4}-\d{2}-\d{2}$/.test(override) ? override : todayKst();
  const market = await isKrxOpen(date);
  if (!market.open) return NextResponse.json({ ok: true, skipped: `휴장일(${market.source})`, date });

  const summary = await briefSummary(slot);
  const store = getStore();
  await store.saveBrief({ date, slot, headline: summary.body, createdAt: new Date().toISOString() });

  const settings = await store.getSettings();
  const push = await sendPushToAll(summary);
  const kakao = settings.kakaoEnabled ? await sendKakaoMemo(`[${summary.title}]\n${summary.body}\n\n정보 제공용이며 매수·매도 권유가 아니에요.`, summary.url) : { ok: false, reason: "꺼짐" };
  const records = slot === "1700" ? await saveTodayReactions(date) : [];

  return NextResponse.json({ ok: true, date, slot, headline: summary.body, push, kakao, recordsSaved: records.length });
}
