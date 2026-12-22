import { NextResponse } from "next/server";
import { getPhaseInputs } from "@/lib/data";
import { estimatePhase, sectorReview } from "@/lib/brief/rules";
import { sendPushToAll } from "@/lib/notify/push";
import { SAMPLE_QUARTER_RETURNS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

/** 분기마다(실적 발표가 마무리되는 3·5·8·11월 20일) 섹터 교체 후보를 계산해 알린다. 결과는 설정 화면에도 보인다. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  if (!secret && process.env.VERCEL) {
    return NextResponse.json({ ok: false, error: "CRON_SECRET 이 필요해요" }, { status: 500 });
  }
  const settings = await getStore().getSettings();
  const { phase } = estimatePhase(await getPhaseInputs());
  // TODO(데이터): 분기 수익률을 KIS 업종·종목 일별 시세로 계산해 sector_quarter_returns 에 쌓기. 지금은 샘플.
  const candidates = sectorReview(SAMPLE_QUARTER_RETURNS, settings.trackedSectors, phase);
  if (candidates.length) {
    await sendPushToAll({ title: "분기 섹터 점검", body: candidates.map((c) => `${c.name}: ${c.type}`).join(", "), url: "/settings#review" });
  }
  return NextResponse.json({ ok: true, phase, candidates });
}
