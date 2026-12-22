import Link from "next/link";
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { Badge, BackLink, Body, Card, Disclaimer, Eyebrow, H2, Lead, Main, Masthead, MemoNote } from "@/components/ui";
import { allRecords, getEvent, recordsForSeries } from "@/lib/calendar";
import { signedPct, signedPp } from "@/lib/brief/text";
import { SECTORS } from "@/lib/sample-data";
import { diffDays, koreanDate, todayKst } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const e = await getEvent(decodeURIComponent((await params).id));
  return { title: `${e?.title ?? "일정"} · 아침 시장 노트` };
}


/** 새 화면: 일정 상세 — 왜 중요한지, 영향 섹터, 지난 기록 */
export default async function EventDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEvent(decodeURIComponent(id));
  if (!e) notFound();
  const today = todayKst();
  const records = recordsForSeries(await allRecords(), e.seriesKey);
  const d = diffDays(today, e.date);
  const status = d > 0 ? `${d}일 남음` : d === 0 ? "오늘" : "지난 일정";

  return (
    <>
      <Masthead date={koreanDate(today)} tag={e.kind === "industry" ? "산업 이벤트" : e.kind === "market" ? "휴장" : "경제 지표"} title="일정 상세" />
      <Main top={22}>
        <BackLink href={`/calendar?month=${e.date.slice(0, 7)}&day=${e.date}`} label="캘린더" />
        <section className="flex flex-col gap-3">
          <Eyebrow>
            {koreanDate(e.date)}
            {e.endDate ? ` ~ ${Number(e.endDate.slice(8))}일` : ""}
            {e.timeKst ? ` · 한국 시각 ${e.timeKst}` : ""} · {status}
          </Eyebrow>
          <Lead>{e.title}</Lead>
          <div className="flex flex-wrap gap-2">
            <Badge tone="plain">{e.country}</Badge>
            {e.dateStatus === "unconfirmed" ? <Badge tone="down">날짜 확인 필요</Badge> : <Badge tone="up">공식 일정 확인</Badge>}
          </div>
          {e.dateNote ? <Body size={13}>{e.dateNote}</Body> : null}
        </section>

        <section className="flex flex-col gap-3">
          <H2>왜 중요할까요</H2>
          <Body>{e.why}</Body>
        </section>

        {e.sectors.length ? (
          <section className="flex flex-col gap-3">
            <H2>영향 받는 섹터</H2>
            <div className="grid grid-cols-2 gap-2">
              {e.sectors.map((sid) => {
                const s = SECTORS.find((x) => x.id === sid);
                return s ? (
                  <Link key={sid} href={`/sector/${sid}`} className="flex flex-col gap-1 rounded-xl bg-card p-3 no-underline">
                    <span className="text-base font-bold">{s.name}</span>
                    <span className="text-xs text-muted">볼 신호: {s.signals.slice(0, 2).join(", ")}</span>
                  </Link>
                ) : null;
              })}
            </div>
          </section>
        ) : null}

        {e.prepare ? (
          <MemoNote label="미리 볼 것">
            <p className="m-0">{e.prepare}</p>
          </MemoNote>
        ) : null}

        <section className="flex flex-col gap-1">
          <H2 right={<span className="text-muted">같은 일정 {records.length}건</span>}>지난 기록</H2>
          {records.length ? (
            records.map((r) => (
              <Card key={r.id} radius={14} className="mt-2 flex flex-col gap-2 p-[14px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted">{koreanDate(r.date)}</span>
                  {r.isSample ? <Badge tone="plain">샘플 기록</Badge> : null}
                </div>
                {r.result ? <span className="text-base font-bold">{r.result}</span> : null}
                <span className="text-sm text-ink-2">
                  코스피 {signedPct(r.kospiPct, 1)}
                  {r.nasdaqPct != null ? ` · 나스닥 ${signedPct(r.nasdaqPct, 1)}` : ""}
                  {r.sectorMoves.map((m) => ` · ${SECTORS.find((s) => s.id === m.sectorId)?.short ?? m.sectorId} ${signedPp(m.relPct)}`).join("")}
                </span>
                <Body size={13}>{r.memo}</Body>
              </Card>
            ))
          ) : (
            <Body size={13} className="pt-2">아직 기록이 없어요. 이 일정이 지나면 17:00 회고 때 시장 반응이 자동으로 저장돼요.</Body>
          )}
        </section>

        {e.sourceUrl ? (
          <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-ink-2">
            공식 일정 출처 보기 ↗
          </a>
        ) : null}
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
