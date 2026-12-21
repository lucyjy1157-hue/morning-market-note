import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { BackLink, Body, Disclaimer, H2, Main, Masthead } from "@/components/ui";
import { SECTORS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";
import { koreanDate, todayKst } from "@/lib/time";
import type { CalendarEvent } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "일정 추가 · 아침 시장 노트" };

async function addEvent(formData: FormData) {
  "use server";
  const title = String(formData.get("title") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) redirect("/calendar/new?error=1");
  const id = crypto.randomUUID();
  const e: CalendarEvent = {
    id,
    seriesKey: String(formData.get("series") || title).trim().toLowerCase().replace(/\s+/g, "-"),
    title,
    kind: formData.get("kind") === "industry" ? "industry" : "indicator",
    country: (String(formData.get("country")) as CalendarEvent["country"]) || "한국",
    date,
    timeKst: String(formData.get("time") ?? "") || undefined,
    dateStatus: formData.get("confirmed") === "on" ? "confirmed" : "unconfirmed",
    sectors: formData.getAll("sectors").map(String),
    why: String(formData.get("why") ?? "").trim() || "직접 추가한 일정이에요.",
    prepare: String(formData.get("prepare") ?? "").trim() || undefined,
    custom: true,
  };
  await getStore().addCustomEvent(e);
  redirect(`/calendar/${id}`);
}

const field = "box-border w-full min-h-11 rounded-xl border border-line bg-card px-[14px] py-2 font-[inherit] text-base text-ink";

/** 새 화면: 일정 추가 (기획서 '새로운 일정과 이벤트를 계속 추가할 수 있다') */
export default async function NewEvent({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <Masthead date={koreanDate(todayKst())} tag="캘린더" title="일정 추가" />
      <Main top={22}>
        <BackLink href="/calendar" label="캘린더" />
        {error ? <Body size={13} className="text-down-ink">이름과 날짜를 확인해 주세요.</Body> : null}
        <form action={addEvent} className="flex flex-col gap-4">
          <H2>무슨 일정인가요</H2>
          <label className="flex flex-col gap-1 text-sm text-ink-2">
            이름
            <input name="title" required placeholder="예: 삼성전자 4분기 실적 발표" className={field} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm text-ink-2">
              날짜
              <input name="date" type="date" required className={field} />
            </label>
            <label className="flex flex-col gap-1 text-sm text-ink-2">
              한국 시각
              <input name="time" type="time" className={field} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-sm text-ink-2">
              종류
              <select name="kind" className={field}>
                <option value="indicator">경제 지표</option>
                <option value="industry">산업 이벤트</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm text-ink-2">
              나라
              <select name="country" className={field}>
                <option>한국</option>
                <option>미국</option>
                <option>중국</option>
              </select>
            </label>
          </div>
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-1 text-sm text-ink-2">영향 섹터</legend>
            <div className="grid grid-cols-2 gap-2">
              {SECTORS.filter((s) => s.tracked).map((s) => (
                <label key={s.id} className="flex min-h-11 items-center gap-2 rounded-xl bg-card px-3 text-sm">
                  <input type="checkbox" name="sectors" value={s.id} className="size-[18px] accent-accent" /> {s.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="flex flex-col gap-1 text-sm text-ink-2">
            왜 중요한지
            <textarea name="why" rows={3} className={`${field} resize-y leading-[1.6]`} placeholder="예: 반도체 업황을 숫자로 처음 확인하는 날" />
          </label>
          <label className="flex flex-col gap-1 text-sm text-ink-2">
            미리 볼 것 (선택)
            <input name="prepare" className={field} />
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="confirmed" className="size-[18px] accent-accent" /> 공식 사이트에서 날짜를 확인했어요
          </label>
          <button type="submit" className="min-h-12 cursor-pointer rounded-full border-0 bg-ink font-[inherit] text-md font-bold text-paper">
            저장하기
          </button>
        </form>
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
