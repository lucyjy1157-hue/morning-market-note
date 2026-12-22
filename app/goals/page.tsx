import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { SampleBanner } from "@/components/SampleBanner";
import { Body, Card, Disclaimer, Eyebrow, GoalCard, H2, Lead, Main, Mark, Masthead, MemoNote, MiniStat } from "@/components/ui";
import { goalView } from "@/lib/brief/rules";
import { manwon } from "@/lib/brief/text";
import { SAMPLE_GOAL } from "@/lib/sample-data";
import { getStore } from "@/lib/store";
import { koreanDate, todayKst } from "@/lib/time";

export const dynamic = "force-dynamic";
export const metadata = { title: "목표 · 아침 시장 노트" };

async function record(formData: FormData) {
  "use server";
  const kind = formData.get("kind");
  const month = String(formData.get("month") || todayKst().slice(0, 7));
  const raw = String(formData.get("amount") ?? "").replace(/[^0-9-]/g, "");
  const amount = Number(raw);
  if (!raw || !Number.isFinite(amount) || amount === 0) redirect("/goals?error=1#record");
  const store = getStore();
  if (kind === "deposit") await store.addDeposit(month, Math.abs(amount));
  else await store.addProfit(month, kind === "loss" ? -Math.abs(amount) : amount);
  revalidatePath("/goals");
  redirect("/goals?saved=1#record");
}


/** 새 화면: 목표 — 원금, 누적·월평균 수익, 단계별 목표, 다음 단계까지 걸리는 시간 */
export default async function Goals({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const today = todayKst();
  const saved = await getStore().getGoal();
  const g = saved ?? SAMPLE_GOAL;
  const v = goalView(g, today.slice(0, 7));
  const labels = g.milestones.map((m) => manwon(m).replace(" 원", ""));
  const history = [...new Set([...g.profits.map((p) => p.month), ...g.deposits.map((d) => d.month)])].sort().reverse();

  return (
    <>
      <SampleBanner show={!saved} parts={["목표"]} />
      <Masthead date={koreanDate(today)} tag={`${g.startedOn.slice(0, 7).replace("-", "년 ")}월 시작`} title="목표" subtitle="월 수익 목표까지 얼마나 왔는지 차근차근 봐요." />
      <Main>
        <section className="flex flex-col gap-3">
          <Eyebrow>지금 속도라면</Eyebrow>
          <Lead>
            월 {manwon(v.next)}까지{" "}
            <Mark>{v.monthsToNext === null ? "아직 계산하기 일러요" : v.monthsToNext === 0 ? "이미 도착했어요" : `약 ${v.monthsToNext}개월`}</Mark>
            {v.monthsToNext ? " 남았어요." : ""}
          </Lead>
          <Body>
            지금까지 월평균 {manwon(v.monthlyAvgProfit)}, 원금 대비 월 {(v.monthlyReturn * 100).toFixed(2)}%를 벌었어요. 이 비율이 이어지고 매달 비슷하게 입금한다고 가정한 계산이에요. 수익을 보장하지 않아요.
          </Body>
        </section>

        <GoalCard
          title={`월 ${manwon(v.next)}까지 ${Math.round(v.progressToNext * 100)}% 왔어요`}
          position={v.barPosition}
          milestones={labels}
          activeIndex={v.nextIndex}
          footer={`이번 달 ${manwon(v.thisMonthProfit)} · 원금 ${manwon(v.principal)}`}
        />

        <Card className="grid grid-cols-2 gap-x-[10px] gap-y-4 p-[18px]">
          <MiniStat label="현재 원금" value={manwon(v.principal)} note={`처음 ${manwon(g.initialPrincipal)} + 입금 ${manwon(v.totalDeposits)}`} />
          <MiniStat label="누적 수익" value={manwon(v.cumulativeProfit, true)} note={`${v.months}개월 동안`} />
          <MiniStat label="월 평균 수익" value={manwon(v.monthlyAvgProfit)} />
          <MiniStat label="이번 달" value={manwon(v.thisMonthProfit, true)} />
        </Card>

        <section className="flex flex-col gap-3">
          <H2>단계별 목표</H2>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {g.milestones.map((m, i) => {
              const done = v.monthlyAvgProfit >= m;
              const current = i === v.nextIndex && !done;
              return (
                <li key={m} className={`flex items-center justify-between rounded-xl px-[14px] py-3 ${current ? "bg-ink text-paper" : "bg-card"}`}>
                  <span className="text-base font-bold">월 {manwon(m)}</span>
                  <span className={`text-xs ${current ? "text-night-muted" : "text-muted"}`}>
                    {done ? "도착" : current ? (v.monthsToNext ? `지금 속도로 약 ${v.monthsToNext}개월` : "다음 목표") : `원금 약 ${manwon(v.requiredPrincipalFor(m))} 필요`}
                  </span>
                </li>
              );
            })}
          </ol>
          <Body size={12}>오른쪽 원금은 연 10% 수익을 가정한 감 잡기용 계산이에요. 월 300만 원에는 약 {manwon(v.requiredPrincipalFor(3_000_000))}이 필요해요.</Body>
        </section>

        <section id="record" className="flex scroll-mt-4 flex-col gap-3">
          <H2>기록하기</H2>
          {sp.saved ? <Body size={13} className="text-up-ink">저장했어요.</Body> : null}
          {sp.error ? <Body size={13} className="text-down-ink">금액을 숫자로 적어 주세요.</Body> : null}
          <form action={record} className="flex flex-col gap-3 rounded-[18px] bg-card p-[18px]">
            <fieldset className="m-0 grid grid-cols-3 gap-1 rounded-full border-0 bg-track p-1">
              <legend className="sr-only">무엇을 기록할까요</legend>
              <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm has-checked:bg-card has-checked:font-bold">
                <input type="radio" name="kind" value="profit" defaultChecked className="sr-only" /> 수익
              </label>
              <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-full text-sm has-checked:bg-card has-checked:font-bold has-focus-visible:outline-2">
                <input type="radio" name="kind" value="loss" className="sr-only" /> 손실
              </label>
              <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm has-checked:bg-card has-checked:font-bold">
                <input type="radio" name="kind" value="deposit" className="sr-only" /> 입금
              </label>
            </fieldset>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex min-w-0 flex-col gap-[6px] text-sm text-ink-2">
                금액(원)
                <input name="amount" inputMode="numeric" required placeholder="예: 12000" className="field" />
              </label>
              <label className="flex min-w-0 flex-col gap-[6px] text-sm text-ink-2">
                월
                <input name="month" type="month" defaultValue={today.slice(0, 7)} className="field" />
              </label>
            </div>
            <button type="submit" className="btn btn-solid w-full">
              저장하기
            </button>
          </form>
        </section>

        <section className="flex flex-col gap-1">
          <H2>월별 기록</H2>
          {history.map((month) => {
            const p = g.profits.find((x) => x.month === month)?.amount ?? 0;
            const d = g.deposits.find((x) => x.month === month)?.amount ?? 0;
            return (
              <div key={month} className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-2 border-b border-line-soft py-3 text-base">
                <span className="text-muted">{month.replace("-", ".")}</span>
                <span className="text-xs text-ink-2">{d ? `입금 ${manwon(d)}` : "입금 없음"}</span>
                <span className="tabular font-bold">{manwon(p, true)}</span>
              </div>
            );
          })}
        </section>

        <MemoNote label="목표를 볼 때">
          <p className="m-0">수익은 달마다 들쭉날쭉해요. 한 달 결과보다 월평균과 원금이 꾸준히 느는지를 보세요.</p>
        </MemoNote>
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
