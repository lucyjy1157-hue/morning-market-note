import Link from "next/link";
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { SampleBanner } from "@/components/SampleBanner";
import { Badge, BackLink, Body, Card, Disclaimer, Eyebrow, H2, Lead, Main, Masthead, MemoNote, MiniStat, Segmented } from "@/components/ui";
import { allEvents, allRecords } from "@/lib/calendar";
import { getMarketSnapshot, getPhaseInputs, PERIOD_LABEL, parsePeriod } from "@/lib/data";
import { estimatePhase, sectorFavor } from "@/lib/brief/rules";
import { priceText, signedPct, signedPp } from "@/lib/brief/text";
import { SECTORS, STOCKS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";
import { koreanDate, koreanMonthDay, todayKst } from "@/lib/time";
import type { Period, Phase } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = SECTORS.find((x) => x.id === id);
  return { title: `${s?.name ?? "섹터"} · 아침 시장 노트` };
}


const PHASES: Phase[] = ["회복기", "확장기", "둔화기", "침체기"];

/** 새 화면: 섹터 상세 — 주기, 지금 국면에 유리한지, 대표 종목, 관련 일정 */
export default async function SectorDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ period?: string }> }) {
  const { id } = await params;
  const sector = SECTORS.find((s) => s.id === id);
  if (!sector) notFound();
  const period = parsePeriod((await searchParams).period);
  const settings = await getStore().getSettings();
  const [snap, phaseIn, events, records] = await Promise.all([getMarketSnapshot(period, settings.watchlist), getPhaseInputs(), allEvents(), allRecords()]);
  const today = todayKst();
  const { phase, reason } = estimatePhase(phaseIn);
  const favor = sectorFavor(sector, phase, Number(today.slice(5, 7)));
  const perf = snap.sectors.find((s) => s.id === id);
  const leaders = STOCKS.filter((s) => s.sectorId === id);
  const quotes = leaders.map((l) => snap.stocks.find((q) => q.code === l.code)).filter((q) => q !== undefined);
  const related = events.filter((e) => e.sectors.includes(id) && e.date >= today).filter((e, i, arr) => arr.findIndex((x) => x.seriesKey === e.seriesKey) === i).slice(0, 4);
  const past = records.filter((r) => r.sectorMoves.some((m) => m.sectorId === id)).slice(0, 3);
  const periods: Period[] = ["1d", "1w", "1m", "3m"];

  return (
    <>
      <SampleBanner show={snap.isSample} parts={snap.sampleParts} />
      <Masthead date={koreanDate(today)} tag={settings.trackedSectors.includes(id) ? "추적 중인 섹터" : "추적하지 않는 섹터"} title="섹터 상세">
        <Segmented label="기간" cols={4} items={periods.map((p) => ({ href: `/sector/${id}?period=${p}`, label: PERIOD_LABEL[p], on: p === period }))} />
      </Masthead>
      <Main top={22}>
        <BackLink href="/dashboard" label="대시보드" />
        <section className="flex flex-col gap-3">
          <Eyebrow>{sector.cycle}</Eyebrow>
          <Lead>{sector.name}</Lead>
          {perf ? (
            <div className="grid grid-cols-2 gap-[10px]">
              <MiniStat label={`${PERIOD_LABEL[period]} 등락`} value={signedPct(perf.changePct)} />
              <MiniStat label="코스피 대비" value={signedPp(perf.relPct)} note={perf.relPct >= 0 ? "시장보다 강해요" : "시장보다 약해요"} />
            </div>
          ) : (
            <Body size={13}>이 섹터의 등락 데이터는 아직 없어요.</Body>
          )}
        </section>

        <Card className="flex flex-col gap-3 p-[18px]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="m-0 font-serif text-h2 font-bold">지금 국면에서는</h2>
            <Badge tone={favor.favorable ? "up" : "plain"}>{favor.favorable ? "유리한 편" : "중립"}</Badge>
          </div>
          <Body>{favor.note}</Body>
          <div className="grid grid-cols-4 gap-1" role="list" aria-label="경기 국면별 유리 여부">
            {PHASES.map((p) => {
              const on = sector.favorablePhases.includes(p);
              return (
                <span key={p} role="listitem" className={`flex min-h-10 flex-col items-center justify-center rounded-xl text-xs ${p === phase ? "border-2 border-ink" : ""} ${on ? "bg-up-bg font-bold text-up-ink" : "bg-track text-muted"}`}>
                  {p}
                </span>
              );
            })}
          </div>
          <Body size={12}>
            초록 칸이 이 섹터에 유리한 국면, 테두리가 지금 국면이에요. {reason}
          </Body>
        </Card>

        <section className="flex flex-col gap-3">
          <H2>주기 읽는 법</H2>
          <dl className="m-0 grid grid-cols-[88px_minmax(0,1fr)] gap-x-3 gap-y-2 text-base leading-[1.6]">
            <dt className="text-muted">유리한 환경</dt>
            <dd className="m-0">{sector.favorableEnv}</dd>
            <dt className="text-muted">볼 신호</dt>
            <dd className="m-0">{sector.signals.join(", ")}</dd>
            {sector.extraRule ? (
              <>
                <dt className="text-muted">참고</dt>
                <dd className="m-0">{sector.extraRule}</dd>
              </>
            ) : null}
          </dl>
        </section>

        <section className="flex flex-col gap-1">
          <H2>대표 종목</H2>
          {quotes.length ? (
            quotes.map((q, i) => (
              <Link key={q.code} href={`/stock/${q.code}`} className={`flex items-center justify-between py-3 no-underline ${i < quotes.length - 1 ? "border-b border-line-soft" : ""}`}>
                <span className="flex flex-col gap-[2px]">
                  <span className="text-md font-bold">{q.name}</span>
                  <span className="text-xs text-muted">
                    {q.market === "KR" ? "한국" : "미국"} · {priceText(q.price, q.currency)}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-[2px]">
                  <span className="tabular text-base font-bold">{signedPct(q.changePct)}</span>
                  <span className="text-2xs text-muted">
                    {q.market === "KR" ? "코스피" : "나스닥"} 대비 {signedPp(q.relPct)}
                  </span>
                </span>
              </Link>
            ))
          ) : (
            <Body size={13} className="pt-2">대표 종목이 아직 정해지지 않았어요.</Body>
          )}
        </section>

        <section className="flex flex-col gap-1">
          <H2>다가오는 관련 일정</H2>
          {related.length ? (
            related.map((e) => (
              <Link key={e.id} href={`/calendar/${e.id}`} className="flex items-center justify-between gap-2 border-b border-line-soft py-3 no-underline">
                <span className="text-base font-bold">{e.title}</span>
                <span className="shrink-0 text-xs text-muted">
                  {koreanMonthDay(e.date)}
                  {e.dateStatus === "unconfirmed" ? " · 확인 필요" : ""}
                </span>
              </Link>
            ))
          ) : (
            <Body size={13} className="pt-2">등록된 관련 일정이 없어요.</Body>
          )}
        </section>

        {past.length ? (
          <MemoNote label="지난 기록에서">
            {past.map((r) => {
              const mv = r.sectorMoves.find((m) => m.sectorId === id)!;
              return (
                <p key={r.id} className="m-0">
                  {r.date.slice(0, 4)}년 {Number(r.date.slice(5, 7))}월 {r.eventTitle}: 코스피 대비 {signedPp(mv.relPct)}
                  {r.isSample ? " (샘플)" : ""}
                </p>
              );
            })}
          </MemoNote>
        ) : null}

        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
