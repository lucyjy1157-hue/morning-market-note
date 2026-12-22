import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { BriefLinks } from "@/components/BriefLinks";
import { DiaryForm } from "@/components/DiaryForm";
import { SampleBanner } from "@/components/SampleBanner";
import { Badge, Body, Card, Disclaimer, Eyebrow, GoalCard, H2, Lead, Main, Mark, Masthead, MemoNote, MiniStat, RelBar, StatPair, Timeline } from "@/components/ui";
import { composeClosing } from "@/lib/brief/compose";
import { fmt, manwon, signedPct, signedPp } from "@/lib/brief/text";
import { koreanDate, koreanMonthDay } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "17:00 장마감 회고 · 아침 시장 노트" };

/** design/Closing.dc.html — 17:00 장마감 회고 */
export default async function Closing() {
  const c = await composeClosing();
  const { snap, goal } = c;
  return (
    <>
      <SampleBanner show={snap.isSample || c.goalIsSample} parts={[...snap.sampleParts, ...(c.goalIsSample ? ["목표"] : [])]} />
      <Masthead date={koreanDate(c.today)} tag={`${c.settings.briefTimes["1700"]} · 장마감`} title="장마감 회고" side={`${c.settings.displayName} 님 전용`} subtitle="오늘도 수고했어요. 시장이 어땠는지 같이 정리해요." />
      <Main>
        <section className="flex flex-col gap-3">
          <Eyebrow>오늘의 결론</Eyebrow>
          <Lead>
            {c.headline.pre}
            <Mark>{c.headline.mark}</Mark>
            {c.headline.post}
          </Lead>
          <Body>{c.reasons}</Body>
        </section>

        <section className="flex flex-col gap-3">
          <H2>오늘 한국장</H2>
          <StatPair
            items={[
              { label: "코스피", value: fmt(snap.kospi.value), sub: signedPct(snap.kospi.changePct) },
              { label: "코스닥", value: fmt(snap.kosdaq.value), sub: signedPct(snap.kosdaq.changePct) },
            ]}
          />
          <div className="grid grid-cols-2 gap-[10px] border-t border-dashed border-line pt-3">
            <MiniStat label="원달러 환율 마감" value={`${fmt(snap.usdkrw.value, 1)}원`} />
            <MiniStat label="외국인 순매수" value={snap.foreignNetBuy != null ? `${snap.foreignNetBuy >= 0 ? "+" : "−"}${Math.abs(snap.foreignNetBuy).toLocaleString("ko-KR")}억 원` : "집계 전"} />
          </div>
        </section>

        <Card className="flex flex-col gap-[14px] p-[18px]">
          <div className="flex flex-col gap-[2px]">
            <h2 className="m-0 font-serif text-h2 font-bold">아침 노트 채점</h2>
            <span className="text-xs text-muted">아침에 본 것과 실제 시장을 나란히 봐요</span>
          </div>
          {c.grades.map((g, i) => (
            <div key={i} className={`flex flex-col gap-[6px] ${i < c.grades.length - 1 ? "border-b border-dashed border-line pb-3" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted">아침에 본 것</span>
                <Badge tone={g.ok ? "up" : "down"}>{g.ok ? "맞았어요" : "달랐어요"}</Badge>
              </div>
              <span className="text-base leading-[1.5] font-bold">{g.check.text}</span>
              <span className="text-sm leading-[1.6] text-ink-2">실제로는: {g.actual}</span>
            </div>
          ))}
        </Card>

        <section className="flex flex-col gap-3">
          <H2 right={<span className="text-muted">코스피 대비</span>}>내 섹터 성적표</H2>
          <div className="flex flex-col gap-[10px]">
            {c.sectors.map((s) => (
              <Link key={s.id} href={`/sector/${s.id}`} className="grid grid-cols-[112px_minmax(0,1fr)_64px] items-center gap-[10px] no-underline">
                <span className="text-base font-medium">{s.name}</span>
                <RelBar rel={s.relPct} max={c.maxAbsRel} />
                <span className="tabular text-right text-sm font-bold">{signedPp(s.relPct)}</span>
              </Link>
            ))}
          </div>
          <Body size={12}>가운데 선이 코스피예요. 오른쪽이면 시장보다 강했고, 왼쪽이면 약했어요.</Body>
        </section>

        {c.memo ? (
          <MemoNote label="내년의 나에게 메모" right="캘린더에 저장돼요">
            <span className="block text-md font-bold">{c.memo.title}</span>
            <p className="m-0 mt-[10px] text-sm leading-[1.7]">
              발표 결과: {c.memo.result}
              <br />
              시장 반응: {c.memo.reaction}
            </p>
          </MemoNote>
        ) : (
          <MemoNote label="내년의 나에게 메모" right="캘린더에 저장돼요">
            <span className="block text-md font-bold">오늘은 기록할 지표·이벤트가 없었어요</span>
            <p className="m-0 mt-[10px] text-sm leading-[1.7]">
              {c.nextRecordEvent ? (
                <>
                  다음 기록:{" "}
                  <Link href={`/calendar/${c.nextRecordEvent.id}`} className="text-memo-ink">
                    {koreanMonthDay(c.nextRecordEvent.date)} {c.nextRecordEvent.title}
                  </Link>
                </>
              ) : (
                "다가오는 일정이 생기면 그날 시장 반응을 자동으로 남겨 둘게요."
              )}
            </p>
          </MemoNote>
        )}

        <section className="flex flex-col gap-[10px]">
          <H2>한 줄 투자 일기</H2>
          <label htmlFor="diary" className="text-sm text-ink-2">
            오늘 배운 것, 아쉬웠던 것을 적어 두세요.
          </label>
          <DiaryForm date={c.today} initial={c.diary} />
        </section>

        <section className="flex flex-col gap-[14px]">
          <H2>내일 볼 것</H2>
          <Timeline
            items={c.tomorrow.map((w, i) => ({
              key: w.event.id,
              when: w.when,
              title: w.event.title,
              line: w.event.kind !== "market" && w.event.country.includes("미국") && w.event.date === c.today ? "내일 아침 노트에서 결과를 정리해 드려요" : w.line,
              active: i === 0,
              href: `/calendar/${w.event.id}`,
            }))}
          />
        </section>

        <GoalCard
          title={`오늘 ${manwon(goal.todayProfit ?? 0, true)}, 이번 달 ${manwon(goal.thisMonthProfit)}이에요`}
          position={goal.barPosition}
          milestones={["10만", "50만", "100만", "300만"]}
          activeIndex={goal.nextIndex}
          action={{ href: "/goals#record", label: "오늘 수익·입금 기록하기" }}
        />

        <BriefLinks current="1700" />
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
