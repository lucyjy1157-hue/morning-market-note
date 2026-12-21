import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { BriefLinks } from "@/components/BriefLinks";
import { CheckItem } from "@/components/CheckItem";
import { SampleBanner } from "@/components/SampleBanner";
import { Body, Card, Disclaimer, Eyebrow, GoalCard, H2, Lead, Main, Mark, Masthead, MemoNote, MiniStat, StatPair, Timeline, VixGauge, WeatherIcon } from "@/components/ui";
import { composeMorning } from "@/lib/brief/compose";
import { fmt, manwon, signedPct, signedPp } from "@/lib/brief/text";
import { koreanDate } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "07:30 아침 노트 · 아침 시장 노트" };

/** design/Main.dc.html — 07:30 아침 노트 (상세판) */
export default async function MorningNote() {
  const m = await composeMorning();
  const { snap, goal } = m;
  const milestoneLabels = ["10만", "50만", "100만", "300만"];
  return (
    <>
      <SampleBanner show={snap.isSample || m.goalIsSample} parts={snap.isSample ? snap.sampleParts : ["목표"]} />
      <Masthead date={koreanDate(m.today)} tag={`${m.settings.briefTimes["0730"]} · 상세판`} title="아침 시장 노트" side={`${m.settings.displayName} 님 전용`} subtitle="좋은 아침이에요. 오늘 시장, 이것부터 보면 돼요." />
      <Main>
        <section className="flex flex-col gap-3">
          <Eyebrow>오늘의 한 줄</Eyebrow>
          <Lead>
            {m.headline.pre}
            <Mark>{m.headline.mark}</Mark>
            {m.headline.post}
          </Lead>
          <Body>{m.reasons}</Body>
          {m.aiSummary ? <Body size={13}>AI 요약: {m.aiSummary}</Body> : null}
        </section>

        <section className="flex flex-col gap-3">
          <H2>간밤 미국장</H2>
          <StatPair
            items={[
              { label: "나스닥", value: fmt(snap.nasdaq.value), sub: signedPct(snap.nasdaq.changePct) },
              { label: "S&P 500", value: fmt(snap.sp500.value), sub: signedPct(snap.sp500.changePct) },
            ]}
          />
          <Body size={13}>{m.usNote}</Body>
        </section>

        <Card className="flex flex-col gap-[14px] p-[18px]">
          <div className="flex items-center gap-[14px]">
            <WeatherIcon kind={m.weather.kind} />
            <div className="flex flex-col gap-[2px]">
              <span className="text-xs text-muted">오늘의 시장 날씨</span>
              <span className="font-serif text-xl font-bold">{m.weather.label}</span>
              <span className="text-xs text-ink-2">빅스(공포지수) {snap.vix.value.toFixed(2)}</span>
            </div>
          </div>
          <VixGauge kind={m.weather.kind} />
          <div className="grid grid-cols-2 gap-[10px] border-t border-dashed border-line pt-3">
            <MiniStat label="달러 인덱스" value={snap.dollarIndex.value.toFixed(2)} note={m.dollarLabel.split(" · ")[0]} />
            <MiniStat label="원달러 환율" value={`${fmt(snap.usdkrw.value, 1)}원`} note={m.fxLabel} />
          </div>
        </Card>

        <section className="flex flex-col gap-3">
          <H2
            right={
              <>
                지금은 <b>{m.phase}</b>
              </>
            }
          >
            내 섹터
          </H2>
          <div className="grid grid-cols-2 gap-2">
            {m.sectors.map((s) => (
              <Link key={s.id} href={`/sector/${s.id}`} className="flex flex-col gap-1 rounded-xl bg-card p-3 no-underline" title={s.note}>
                <span className="flex items-center justify-between gap-[6px]">
                  <span className="text-base font-bold">{s.name}</span>
                  <span
                    className={`box-border size-[9px] shrink-0 rounded-full border-[1.5px] border-accent ${s.favorable ? "bg-accent" : ""}`}
                    aria-label={s.favorable ? "지금 국면에 유리" : "지금 국면에 중립"}
                  />
                </span>
                <span className="text-xs text-muted">코스피 대비 {signedPp(s.relPct)}</span>
              </Link>
            ))}
          </div>
          <Body size={12}>점이 채워지면 지금 국면에 유리한 편이에요.</Body>
        </section>

        <section className="flex flex-col gap-[14px]">
          <H2>이번 주 일정</H2>
          <Timeline items={m.week.map((w, i) => ({ key: w.event.id, when: w.when, title: w.event.title, line: w.line, active: i === 0, href: `/calendar/${w.event.id}` }))} />
        </section>

        {m.lastYear ? (
          <MemoNote label="작년 이맘때 메모" right={m.lastYear.isSample ? "샘플 기록" : undefined}>
            <p className="m-0">{m.lastYear.text}</p>
          </MemoNote>
        ) : (
          <MemoNote label="작년 이맘때 메모">
            <p className="m-0">아직 쌓인 기록이 없어요. 17:00 회고가 끝나면 그날 일정의 시장 반응이 자동으로 저장돼요.</p>
          </MemoNote>
        )}

        <section className="flex flex-col gap-[10px]">
          <H2>개장 전 체크</H2>
          {m.checklist.map((c, i) => (
            <CheckItem key={i} id={`check-${m.today}-${i}`}>
              {c.text}
            </CheckItem>
          ))}
        </section>

        <section className="flex flex-col gap-1">
          <H2 right={<span className="text-muted">내 섹터 기준</span>}>오늘 꼭 볼 뉴스</H2>
          {m.news.map((n, i) => (
            <a
              key={n.id}
              href={n.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex gap-[14px] py-3 text-ink no-underline ${i < m.news.length - 1 ? "border-b border-line-soft" : ""}`}
            >
              <span className="w-[18px] shrink-0 font-serif text-rank leading-none font-black text-accent">{i + 1}</span>
              <span className="flex flex-col gap-1">
                <span className="text-2xs text-muted">
                  {m.sectors.find((s) => s.id === n.sectorId)?.name ?? n.sectorId} · {n.source} · {n.publishedAt}
                </span>
                <span className="text-md leading-[1.5] font-bold">{n.title}</span>
                <span className="text-sm leading-[1.6] text-ink-2">{n.impact}</span>
              </span>
            </a>
          ))}
        </section>

        <Link href="/goals" className="no-underline hover:text-paper">
          <GoalCard
            title={`월 ${manwon(goal.next)}까지 ${Math.round(goal.progressToNext * 100)}% 왔어요`}
            position={goal.barPosition}
            milestones={milestoneLabels}
            activeIndex={goal.nextIndex}
            footer={`이번 달 ${manwon(goal.thisMonthProfit)} · 원금 ${manwon(goal.principal)}`}
          />
        </Link>

        <BriefLinks current="0730" />
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
