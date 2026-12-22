import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { SampleBanner } from "@/components/SampleBanner";
import { Badge, Body, Card, Disclaimer, H2, Main, Masthead, MiniStat, RelBar, Segmented, Sparkline } from "@/components/ui";
import { allEvents } from "@/lib/calendar";
import { getMarketSnapshot, getPhaseInputs, PERIOD_LABEL, parsePeriod } from "@/lib/data";
import { estimatePhase, marketWeather } from "@/lib/brief/rules";
import { fmt, priceText, signedPct, signedPp } from "@/lib/brief/text";
import { SECTORS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";
import { koreanDate, koreanMonthDay, todayKst } from "@/lib/time";
import type { Period } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "시장 대시보드 · 아침 시장 노트" };

/** design/Dashboard.dc.html — 시장 대시보드 */
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const period = parsePeriod((await searchParams).period);
  const settings = await getStore().getSettings();
  const [snap, phaseIn, events] = await Promise.all([getMarketSnapshot(period, settings.watchlist), getPhaseInputs(), allEvents()]);
  const today = todayKst();
  const { phase } = estimatePhase(phaseIn);
  const weather = marketWeather(snap.vix.value);
  const sectors = snap.sectors.filter((s) => settings.trackedSectors.includes(s.id));
  const maxAbs = Math.max(1, ...sectors.map((s) => Math.abs(s.relPct)));
  const watch = settings.watchlist.map((c) => snap.stocks.find((s) => s.code === c)).filter((s) => s !== undefined);
  const indices = [
    { name: "코스피", market: "한국", q: snap.kospi },
    { name: "코스닥", market: "한국", q: snap.kosdaq },
    { name: "나스닥", market: "미국", q: snap.nasdaq },
    { name: "S&P 500", market: "미국", q: snap.sp500 },
  ];
  const periods: Period[] = ["1d", "1w", "1m", "3m"];
  const nextOf = (id?: string) => {
    if (!id) return null;
    const series = events.find((e) => e.id === id)?.seriesKey;
    return events.find((e) => e.seriesKey === series && e.date >= today) ?? null;
  };
  const relLabel = (rel: number) => (rel <= -1.5 ? { tone: "down" as const, text: "시장보다 유독 약함" } : rel >= 1.5 ? { tone: "up" as const, text: "시장보다 강함" } : { tone: "up" as const, text: "시장과 비슷" });

  return (
    <>
      <SampleBanner show parts={[...snap.sampleParts, "한국 기준금리"]} />
      <Masthead date={koreanDate(today)} tag={`${snap.asOf} 기준`} title="시장 대시보드" side={<Link href="/settings" className="text-xs text-muted">설정</Link>}>
        <Segmented label="기간" cols={4} items={periods.map((p) => ({ href: `/dashboard?period=${p}`, label: PERIOD_LABEL[p], on: p === period }))} />
      </Masthead>
      <Main top={22}>
        <section className="flex flex-col gap-3">
          <H2>지수</H2>
          <div className="grid grid-cols-2 gap-2">
            {indices.map((i) => (
              <div key={i.name} className="flex flex-col gap-1 rounded-[14px] bg-card p-[14px]">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-bold">{i.name}</span>
                  <span className="text-2xs text-muted">{i.market}</span>
                </div>
                <span className="tabular font-serif text-xl font-bold">{fmt(i.q.value)}</span>
                <span className="tabular text-xs font-bold text-muted">{signedPct(i.q.changePct)}</span>
                <Sparkline data={i.q.spark} />
              </div>
            ))}
          </div>
          <Body size={12}>작은 선은 {period === "1d" ? "최근 1개월" : `선택한 기간(${PERIOD_LABEL[period]})`}의 흐름이에요.</Body>
        </section>

        <Card className="flex flex-col gap-[14px] p-[18px]">
          <div className="flex items-baseline justify-between">
            <h2 className="m-0 font-serif text-h2 font-bold">시장 날씨</h2>
            <span className="text-xs text-ink-2">
              지금은 <b>{weather.label}</b>
            </span>
          </div>
          <div className="flex flex-col gap-[6px]">
            <div className="flex items-baseline justify-between">
              <span className="text-sm">빅스 (공포지수)</span>
              <span className="tabular text-lg font-bold">{snap.vix.value.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-[4fr_2fr_4fr] gap-1">
              {(["clear", "cloudy", "storm"] as const).map((k) => (
                <div key={k} className={`h-[6px] rounded-[3px] ${k === weather.kind ? "bg-ink" : "bg-line"}`} />
              ))}
            </div>
            <div className="grid grid-cols-[4fr_2fr_4fr] gap-1 text-2xs text-muted">
              <span>맑음 · 20 미만</span>
              <span>흐림</span>
              <span className="text-right">폭풍 · 30 이상</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-[10px] border-t border-dashed border-line pt-3">
            <MiniStat label="달러 인덱스" value={snap.dollarIndex.value.toFixed(2)} note="강하면 한국 주식엔 부담" />
            <MiniStat label="원달러 환율" value={`${fmt(snap.usdkrw.value, 1)}원`} note={`${PERIOD_LABEL[period]} ${snap.usdkrw.change >= 0 ? "+" : "−"}${Math.abs(snap.usdkrw.change).toFixed(1)}원`} />
          </div>
        </Card>

        <section className="flex flex-col gap-3">
          <H2
            right={
              <>
                지금은 <b>{phase}</b>
              </>
            }
          >
            섹터, 코스피 대비
          </H2>
          <div className="flex flex-col gap-1">
            {sectors.map((s) => (
              <Link key={s.id} href={`/sector/${s.id}`} className="grid min-h-11 grid-cols-[112px_minmax(0,1fr)_64px] items-center gap-[10px] text-ink no-underline">
                <span className="text-base font-medium">{SECTORS.find((d) => d.id === s.id)?.name}</span>
                <RelBar rel={s.relPct} max={maxAbs} />
                <span className="tabular text-right text-sm font-bold">{signedPp(s.relPct)}</span>
              </Link>
            ))}
          </div>
          <Body size={12}>섹터를 누르면 주기와 대표 종목을 볼 수 있어요.</Body>
        </section>

        <section className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between border-b border-line pb-2">
            <h2 className="m-0 font-serif text-h2 font-bold">관심 종목</h2>
            <Link href="/settings#watchlist" className="text-xs text-ink-2">
              편집
            </Link>
          </div>
          {watch.map((s, i) => {
            const sectorName = SECTORS.find((d) => d.id === s.sectorId)?.name ?? "";
            const label = relLabel(s.relPct);
            return (
              <Link key={s.code} href={`/stock/${s.code}`} className={`flex items-center justify-between py-3 no-underline ${i < watch.length - 1 ? "border-b border-line-soft" : ""}`}>
                <span className="flex flex-col gap-[2px]">
                  <span className="text-md font-bold">{s.name}</span>
                  <span className="text-xs text-muted">
                    {sectorName} · {priceText(s.price, s.currency)}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <span className="tabular text-base font-bold">{signedPct(s.changePct)}</span>
                  {s.market === "KR" ? <Badge tone={label.tone}>{label.text}</Badge> : <span className="text-2xs text-muted">나스닥 대비 {signedPp(s.relPct)}</span>}
                </span>
              </Link>
            );
          })}
          {watch.length === 0 ? <Body size={13}>설정에서 관심 종목을 추가해 보세요.</Body> : null}
        </section>

        <section className="flex flex-col gap-1">
          <H2>물가·금리</H2>
          {snap.macro.map((m) => {
            const next = nextOf(m.nextEventId);
            return (
              <Link key={m.id} href={next ? `/calendar/${next.id}` : "/calendar"} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-line-soft py-[11px] no-underline">
                <span className="flex flex-col gap-[2px]">
                  <span className="text-base font-bold">{m.name}</span>
                  <span className="text-xs text-muted">
                    다음 발표 {next ? `${koreanMonthDay(next.date)}${next.dateStatus === "unconfirmed" ? " (날짜 확인 필요)" : ""}` : "미정"}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-[2px]">
                  <span className="tabular text-md font-bold">{m.value}</span>
                  <span className="text-2xs text-muted">{m.note}</span>
                </span>
              </Link>
            );
          })}
        </section>

        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
