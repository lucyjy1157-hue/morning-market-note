import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { BriefLinks } from "@/components/BriefLinks";
import { SampleBanner } from "@/components/SampleBanner";
import { Body, Disclaimer, Eyebrow, H2, Lead, Main, Mark, Masthead, PillLink, Segmented } from "@/components/ui";
import { composeQuick } from "@/lib/brief/compose";
import { fmt, signedPct, signedPp } from "@/lib/brief/text";
import { koreanDate } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "핵심 브리핑 · 아침 시장 노트" };

/** design/Quick.dc.html — 09:10 · 12:00 핵심 브리핑 */
export default async function QuickBrief({ searchParams }: { searchParams: Promise<{ slot?: string }> }) {
  const { slot: raw } = await searchParams;
  const slot = raw === "1200" ? "1200" : "0910";
  const q = await composeQuick(slot);
  const { snap } = q;
  const bt = q.settings.briefTimes;
  const indices = [
    { label: "코스피", value: fmt(snap.kospi.value), sub: signedPct(snap.kospi.changePct) },
    { label: "코스닥", value: fmt(snap.kosdaq.value), sub: signedPct(snap.kosdaq.changePct) },
    { label: "원달러", value: fmt(snap.usdkrw.value, 1), sub: `${snap.usdkrw.change >= 0 ? "+" : "−"}${Math.abs(snap.usdkrw.change).toFixed(1)}원` },
  ];
  return (
    <>
      <SampleBanner show={snap.isSample} parts={snap.sampleParts} />
      <Masthead date={koreanDate(q.today)} tag={`${bt[slot]} · 핵심`} title="핵심 브리핑" side="1분이면 끝나요">
        <Segmented
          label="브리핑 시간"
          cols={2}
          height={40}
          items={[
            { href: "/note/quick?slot=0910", label: `${bt["0910"]} 개장 직후`, on: slot === "0910" },
            { href: "/note/quick?slot=1200", label: `${bt["1200"]} 오전장 정리`, on: slot === "1200" },
          ]}
        />
      </Masthead>
      <Main gap={28} top={22}>
        <section className="flex flex-col gap-[10px]">
          <Eyebrow>지금 한 줄</Eyebrow>
          <Lead size={22}>
            {q.headline.pre}
            <Mark>{q.headline.mark}</Mark>
            {q.headline.post}
          </Lead>
        </section>

        <section className="grid grid-cols-3 rounded-2xl bg-card px-[6px] py-4">
          {indices.map((it, i) => (
            <div key={it.label} className={`flex flex-col items-center gap-[2px] ${i < 2 ? "border-r border-line-soft" : ""}`}>
              <span className="text-xs text-muted">{it.label}</span>
              <span className="tabular text-lg font-bold">{it.value}</span>
              <span className="tabular text-xs font-bold text-muted">{it.sub}</span>
            </div>
          ))}
        </section>

        <section className="flex flex-col gap-3">
          <H2>내 섹터, 지금</H2>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-2 rounded-[14px] bg-up-bg p-[14px]">
              <span className="text-xs font-bold text-up-ink">시장보다 강해요</span>
              {q.strong.length ? (
                q.strong.map((s) => (
                  <Link key={s.id} href={`/sector/${s.id}`} className="flex min-h-9 items-center justify-between gap-[6px] no-underline">
                    <span className="text-base font-bold">{s.name.split("(")[0]}</span>
                    <span className="text-sm text-up-ink">{signedPp(s.relPct)}</span>
                  </Link>
                ))
              ) : (
                <span className="text-sm text-up-ink">아직 없어요</span>
              )}
            </div>
            <div className="flex flex-col gap-2 rounded-[14px] bg-down-bg p-[14px]">
              <span className="text-xs font-bold text-down-ink">시장보다 약해요</span>
              {q.weak.length ? (
                q.weak.map((s) => (
                  <Link key={s.id} href={`/sector/${s.id}`} className="flex min-h-9 items-center justify-between gap-[6px] no-underline">
                    <span className="text-base font-bold">{s.name.split("(")[0]}</span>
                    <span className="text-sm text-down-ink">{signedPp(s.relPct)}</span>
                  </Link>
                ))
              ) : (
                <span className="text-sm text-down-ink">아직 없어요</span>
              )}
            </div>
          </div>
          <Body size={13}>{q.why}</Body>
        </section>

        <section className="flex flex-col gap-2 rounded-2xl bg-card p-4">
          <span className="text-xs text-muted">아침 노트에서 본 것, 지금은?</span>
          <span className="text-md leading-[1.5] font-bold">{q.morningCheck.text}</span>
          <span className="text-sm leading-[1.6] text-ink-2">지금까지: {q.sinceMorning}</span>
        </section>

        <section className="flex flex-col gap-1">
          <H2>관심 종목 중 크게 움직인 것</H2>
          {q.mover ? (
            <Link href={`/stock/${q.mover.code}`} className="flex items-center justify-between py-3 no-underline">
              <span className="flex flex-col gap-[2px]">
                <span className="text-md font-bold">{q.mover.name}</span>
                <span className="text-xs text-muted">
                  {q.sectors.find((s) => s.id === q.mover!.sectorId)?.name ?? ""} · {q.mover.market === "KR" ? "코스피" : "나스닥"} 대비 {signedPp(q.mover.relPct)}
                </span>
              </span>
              <span className="tabular text-md font-bold">{signedPct(q.mover.changePct)}</span>
            </Link>
          ) : (
            <Body size={13} className="pt-2">관심 종목을 추가하면 여기에 보여 드려요.</Body>
          )}
        </section>

        <section className="flex flex-col gap-2 border-l-[3px] border-accent pl-[14px]">
          <span className="text-xs font-bold text-accent">{q.nextLabel}</span>
          <span className="text-base leading-[1.6]">{q.nextLine}</span>
        </section>

        <PillLink href="/note">아침 노트 다시 보기</PillLink>
        <BriefLinks current={slot} />
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
