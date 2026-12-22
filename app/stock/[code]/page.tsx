import Link from "next/link";
import { notFound } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { SampleBanner } from "@/components/SampleBanner";
import { Badge, BackLink, Body, Card, Disclaimer, Eyebrow, H2, Lead, Main, Masthead, MiniStat, Segmented } from "@/components/ui";
import { allEvents } from "@/lib/calendar";
import { getMarketSnapshot, PERIOD_LABEL, parsePeriod } from "@/lib/data";
import { josa, priceText, signedPct, signedPp } from "@/lib/brief/text";
import { SECTORS, STOCKS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";
import { koreanDate, koreanMonthDay, todayKst } from "@/lib/time";
import type { Period } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const s = STOCKS.find((x) => x.code === decodeURIComponent(code));
  return { title: `${s?.name ?? "종목"} · 아침 시장 노트` };
}


/** 새 화면: 종목 상세 — 무엇으로 돈을 버는지, 최근 왜 오르내렸는지, 지수 대비 */
export default async function StockDetail({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ period?: string }> }) {
  const { code } = await params;
  const info = STOCKS.find((s) => s.code === decodeURIComponent(code));
  if (!info) notFound();
  const period = parsePeriod((await searchParams).period);
  const settings = await getStore().getSettings();
  const [snap, events] = await Promise.all([getMarketSnapshot(period, [...settings.watchlist, info.code]), allEvents()]);
  const q = snap.stocks.find((s) => s.code === info.code);
  const sector = SECTORS.find((s) => s.id === info.sectorId)!;
  const base = info.market === "KR" ? { name: "코스피", pct: snap.kospi.changePct } : { name: "나스닥", pct: snap.nasdaq.changePct };
  const verdict = !q
    ? null
    : q.relPct <= -1.5
      ? { tone: "down" as const, text: `${base.name}보다 유독 약해요`, line: `${base.name}${josa(base.name, "이", "가")} ${signedPct(base.pct)}일 때 이 종목은 ${signedPct(q.changePct)}예요. 시장 전체 탓보다 종목·섹터 쪽 이유가 있을 수 있어요.` }
      : q.relPct >= 1.5
        ? { tone: "up" as const, text: `${base.name}보다 강해요`, line: `${base.name}보다 ${signedPp(q.relPct)} 더 움직였어요. 종목·섹터 쪽 호재가 있었을 수 있어요.` }
        : { tone: "up" as const, text: "시장과 비슷해요", line: `${base.name}${josa(base.name, "과", "와")} 비슷하게 움직였어요. 오늘 등락은 시장 전체 분위기 영향이 커 보여요.` };
  const related = events.filter((e) => e.sectors.includes(info.sectorId) && e.date >= todayKst()).filter((e, i, arr) => arr.findIndex((x) => x.seriesKey === e.seriesKey) === i).slice(0, 3);
  const watching = settings.watchlist.includes(info.code);
  const periods: Period[] = ["1d", "1w", "1m", "3m"];

  return (
    <>
      <SampleBanner show={snap.isSample} parts={snap.sampleParts} />
      <Masthead date={koreanDate(todayKst())} tag={`${info.market === "KR" ? "한국" : "미국"} · ${watching ? "관심 종목" : "대표 종목"}`} title="종목 상세">
        <Segmented label="기간" cols={4} items={periods.map((p) => ({ href: `/stock/${info.code}?period=${p}`, label: PERIOD_LABEL[p], on: p === period }))} />
      </Masthead>
      <Main top={22}>
        <BackLink href={`/sector/${info.sectorId}`} label={sector.name} />
        <section className="flex flex-col gap-3">
          <Eyebrow>
            <Link href={`/sector/${sector.id}`} className="text-accent">
              {sector.name}
            </Link>{" "}
            · {info.code}
          </Eyebrow>
          <Lead>{info.name}</Lead>
          {q ? (
            <div className="grid grid-cols-2 gap-[10px]">
              <MiniStat label="현재가" value={priceText(q.price, q.currency)} />
              <MiniStat label={`${PERIOD_LABEL[period]} 등락`} value={signedPct(q.changePct)} note={`${base.name} 대비 ${signedPp(q.relPct)}`} />
            </div>
          ) : null}
        </section>

        {verdict ? (
          <Card className="flex flex-col gap-2 p-[18px]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 font-serif text-h2 font-bold">시장 탓일까, 종목 탓일까</h2>
              <Badge tone={verdict.tone}>{verdict.text}</Badge>
            </div>
            <Body>{verdict.line}</Body>
          </Card>
        ) : null}

        <section className="flex flex-col gap-3">
          <H2>무엇으로 돈을 벌까요</H2>
          <Body>{info.business}</Body>
        </section>

        <section className="flex flex-col gap-3">
          <H2>최근 왜 움직였을까요</H2>
          <Body>{q?.why || "뉴스를 아직 연결하지 않아서 이유까지는 알 수 없어요. 위의 지수 비교로 시장 탓인지 종목 탓인지 먼저 가늠해 보세요."}</Body>
          {q?.why ? <Body size={12}>가능한 이유를 정리한 것이며, 원인을 단정하지 않아요.</Body> : null}
        </section>

        <section className="flex flex-col gap-1">
          <H2>이 종목에 영향을 줄 일정</H2>
          {related.length ? (
            related.map((e) => (
              <Link key={e.id} href={`/calendar/${e.id}`} className="flex items-center justify-between gap-2 border-b border-line-soft py-3 no-underline">
                <span className="text-base font-bold">{e.title}</span>
                <span className="shrink-0 text-xs text-muted">{koreanMonthDay(e.date)}</span>
              </Link>
            ))
          ) : (
            <Body size={13}>등록된 관련 일정이 없어요.</Body>
          )}
        </section>

        <form action={`/api/watchlist`} method="post" className="flex">
          <input type="hidden" name="code" value={info.code} />
          <input type="hidden" name="op" value={watching ? "remove" : "add"} />
          <input type="hidden" name="back" value={`/stock/${info.code}`} />
          <button type="submit" className="min-h-11 cursor-pointer rounded-full border border-ink bg-transparent px-4 font-[inherit] text-sm font-bold text-ink">
            {watching ? "관심 종목에서 빼기" : "관심 종목에 넣기"}
          </button>
        </form>
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
