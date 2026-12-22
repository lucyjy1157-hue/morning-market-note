import "server-only";
import { allEvents, eventsOn } from "../calendar";
import { getMarketSnapshot } from "../data";
import { getStore } from "../store";
import { todayKst } from "../time";
import type { CalendarRecord } from "../types";

/**
 * 17:00 회고 뒤 실행: 오늘 있었던 일정의 실제 시장 반응을 캘린더 기록에 저장한다.
 * 같은 일정·날짜 기록이 있으면 덮어쓴다.
 */
export async function saveTodayReactions(date = todayKst()): Promise<CalendarRecord[]> {
  const store = getStore();
  const settings = await store.getSettings();
  const [snap, events] = await Promise.all([getMarketSnapshot("1d", settings.watchlist), allEvents()]);
  const todays = eventsOn(events, date).filter((e) => e.kind !== "market");
  const saved: CalendarRecord[] = [];
  for (const e of todays) {
    const related = e.sectors.length ? e.sectors : settings.trackedSectors;
    const rec: CalendarRecord = {
      id: `${e.id}:${date}`,
      eventId: e.id,
      seriesKey: e.seriesKey,
      eventTitle: e.title,
      date,
      result: "",
      kospiPct: snap.kospi.changePct,
      nasdaqPct: snap.nasdaq.changePct,
      sectorMoves: related.map((id) => ({ sectorId: id, relPct: snap.sectors.find((s) => s.id === id)?.relPct ?? 0 })),
      stockMoves: snap.stocks.filter((s) => related.includes(s.sectorId)).map((s) => ({ code: s.code, changePct: s.changePct })),
      memo: `${!snap.quotesLive ? "[샘플 시세로 저장됨] " : ""}코스피 ${snap.kospi.changePct.toFixed(2)}%, 관련 섹터 평균 코스피 대비 ${(
        related.reduce((a, id) => a + (snap.sectors.find((s) => s.id === id)?.relPct ?? 0), 0) / related.length
      ).toFixed(1)}%p`,
      isSample: !snap.quotesLive,
    };
    await store.saveRecord(rec);
    saved.push(rec);
  }
  return saved;
}
