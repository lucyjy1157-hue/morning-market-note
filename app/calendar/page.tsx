import Link from "next/link";
import { BottomNav } from "@/components/BottomNav";
import { Badge, Body, Disclaimer, H2, Main, Masthead, MemoNote, PillLink } from "@/components/ui";
import { allEvents, eventsOn, preparationHints, sectorNames } from "@/lib/calendar";
import { koreanDate, koreanMonthDay, parseYmd, todayKst, ymd } from "@/lib/time";
import type { CalendarEvent } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "투자 캘린더 · 아침 시장 노트" };

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

function monthShift(month: string, n: number) {
  const d = parseYmd(`${month}-01`);
  d.setMonth(d.getMonth() + n);
  return ymd(d).slice(0, 7);
}

const kindDot = (e: CalendarEvent) => (e.kind === "industry" ? "bg-marker" : e.kind === "market" ? "bg-dot" : "bg-accent");

/** 새 화면: 투자 캘린더 (월 보기) */
export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string; day?: string }> }) {
  const sp = await searchParams;
  const today = todayKst();
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "") ? sp.month! : today.slice(0, 7);
  const events = await allEvents();
  const first = parseYmd(`${month}-01`);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = first.getDay();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)];
  while (cells.length % 7) cells.push(null);
  const selected = sp.day && sp.day.startsWith(month) ? sp.day : today.startsWith(month) ? today : null;
  const monthEvents = events.filter((e) => e.date.startsWith(month) || (e.endDate && e.endDate.startsWith(month) && !e.date.startsWith(month)));
  const dayEvents = selected ? eventsOn(events, selected) : [];
  const hints = preparationHints(events, today);
  const [y, m] = month.split("-").map(Number);

  return (
    <>
      <Masthead date={koreanDate(today)} tag="지표 · 산업 이벤트" title="투자 캘린더" />
      <Main top={22}>
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Link href={`/calendar?month=${monthShift(month, -1)}`} className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-track text-sm font-bold no-underline" aria-label="이전 달">
              ←
            </Link>
            <h2 className="m-0 font-serif text-xl font-bold">
              {y}년 {m}월
            </h2>
            <Link href={`/calendar?month=${monthShift(month, 1)}`} className="flex min-h-11 min-w-11 items-center justify-center rounded-full bg-track text-sm font-bold no-underline" aria-label="다음 달">
              →
            </Link>
          </div>
          <div className="rounded-[18px] bg-card p-3">
            <div className="grid grid-cols-7 pb-1 text-center text-2xs text-muted">
              {WEEK.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-y-1">
              {cells.map((d, i) => {
                if (!d) return <span key={i} />;
                const evs = eventsOn(events, d);
                const isSel = d === selected;
                const isToday = d === today;
                return (
                  <Link
                    key={d}
                    href={`/calendar?month=${month}&day=${d}`}
                    scroll={false}
                    aria-label={`${koreanMonthDay(d)} 일정 ${evs.length}개`}
                    className={`flex min-h-12 flex-col items-center justify-start gap-1 rounded-xl pt-[6px] text-sm no-underline ${isSel ? "bg-ink text-paper hover:text-paper" : isToday ? "bg-track" : ""}`}
                  >
                    <span className={`tabular ${isToday ? "font-bold" : ""}`}>{Number(d.slice(8))}</span>
                    <span className="flex gap-[3px]">
                      {evs.slice(0, 3).map((e) => (
                        <span key={e.id} className={`size-[6px] rounded-full ${kindDot(e)} ${e.dateStatus === "unconfirmed" ? "opacity-50" : ""}`} />
                      ))}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-muted">
            <span className="flex items-center gap-1"><span className="size-[6px] rounded-full bg-accent" />경제 지표</span>
            <span className="flex items-center gap-1"><span className="size-[6px] rounded-full bg-marker" />산업 이벤트</span>
            <span className="flex items-center gap-1"><span className="size-[6px] rounded-full bg-dot" />휴장</span>
            <span>흐린 점 = 날짜 확인 필요</span>
          </div>
        </section>

        {selected ? (
          <section className="flex flex-col gap-1">
            <H2>{koreanDate(selected)}</H2>
            {dayEvents.length ? dayEvents.map((e) => <EventRow key={e.id} e={e} />) : <Body size={13} className="pt-2">이날은 등록된 일정이 없어요.</Body>}
          </section>
        ) : null}

        {hints.length ? (
          <MemoNote label="미리 볼 섹터">
            {hints.map((h) => (
              <p key={h.id} className="m-0">
                <Link href={`/calendar/${h.id}`} className="font-bold text-memo-ink">
                  {koreanMonthDay(h.date)} {h.title}
                </Link>{" "}
                — {h.prepare}
              </p>
            ))}
          </MemoNote>
        ) : null}

        <section className="flex flex-col gap-1">
          <H2 right={<span className="text-muted">{monthEvents.length}개</span>}>{m}월 일정</H2>
          {monthEvents.length ? monthEvents.map((e) => <EventRow key={e.id} e={e} showDate />) : <Body size={13} className="pt-2">이 달에는 등록된 일정이 없어요.</Body>}
        </section>

        <PillLink href="/calendar/new">일정 추가하기</PillLink>
        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}

function EventRow({ e, showDate = false }: { e: CalendarEvent; showDate?: boolean }) {
  return (
    <Link href={`/calendar/${e.id}`} className="flex items-start justify-between gap-3 border-b border-line-soft py-3 no-underline">
      <span className="flex flex-col gap-[2px]">
        <span className="text-2xs text-muted">
          {showDate ? `${koreanMonthDay(e.date)}${e.endDate ? `~${Number(e.endDate.slice(8))}일` : ""} · ` : ""}
          {e.country}
          {e.timeKst ? ` · ${e.timeKst}` : ""}
        </span>
        <span className="text-md font-bold">{e.title}</span>
        {e.sectors.length ? <span className="text-xs text-ink-2">{sectorNames(e.sectors).join("·")}에 영향</span> : null}
      </span>
      {e.dateStatus === "unconfirmed" ? <Badge tone="down">날짜 확인 필요</Badge> : <Badge tone="plain">{e.kind === "industry" ? "이벤트" : e.kind === "market" ? "휴장" : "지표"}</Badge>}
    </Link>
  );
}
