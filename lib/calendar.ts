import "server-only";
import { CALENDAR_EVENTS, SAMPLE_RECORDS, SECTORS } from "./sample-data";
import { getStore } from "./store";
import { addDays, diffDays, parseYmd } from "./time";
import type { CalendarEvent, CalendarRecord } from "./types";

export async function allEvents(): Promise<CalendarEvent[]> {
  const custom = await getStore().listCustomEvents();
  return [...CALENDAR_EVENTS, ...custom].sort((a, b) => a.date.localeCompare(b.date) || (a.timeKst ?? "").localeCompare(b.timeKst ?? ""));
}

export async function allRecords(): Promise<CalendarRecord[]> {
  const saved = await getStore().listRecords();
  const savedIds = new Set(saved.map((r) => `${r.eventId}:${r.date}`));
  return [...saved, ...SAMPLE_RECORDS.filter((r) => !savedIds.has(`${r.eventId}:${r.date}`))].sort((a, b) => b.date.localeCompare(a.date));
}

export async function getEvent(id: string) {
  return (await allEvents()).find((e) => e.id === id) ?? null;
}

/** 오늘부터 days 일 안의 일정. 너무 적으면 범위를 넓혀 최소 min 개 */
export function upcoming(events: CalendarEvent[], today: string, days = 7, min = 2): CalendarEvent[] {
  const future = events.filter((e) => (e.endDate ?? e.date) >= today);
  const within = future.filter((e) => diffDays(today, e.date) <= days);
  return within.length >= min ? within : future.slice(0, Math.max(min, within.length));
}

export function eventsOn(events: CalendarEvent[], date: string) {
  return events.filter((e) => e.date <= date && (e.endDate ?? e.date) >= date);
}

/** 작년 같은 시기(±21일) 기록 */
export function lastYearRecords(records: CalendarRecord[], today: string, window = 21) {
  const d = parseYmd(today);
  const ly = `${d.getFullYear() - 1}-${today.slice(5)}`;
  return records.filter((r) => Math.abs(diffDays(ly, r.date)) <= window).sort((a, b) => Math.abs(diffDays(ly, a.date)) - Math.abs(diffDays(ly, b.date)));
}

export function recordsForSeries(records: CalendarRecord[], seriesKey: string) {
  return records.filter((r) => r.seriesKey === seriesKey).sort((a, b) => b.date.localeCompare(a.date));
}

export function sectorNames(ids: string[]) {
  return ids.map((id) => SECTORS.find((s) => s.id === id)?.short ?? id);
}

/** 이벤트 전에 미리 볼 섹터 알림: prepare 가 있는 일정 중 30~60일 안에 오는 것 */
export function preparationHints(events: CalendarEvent[], today: string) {
  return events.filter((e) => e.prepare && e.kind === "industry" && diffDays(today, e.date) > 0 && diffDays(today, e.date) <= 60);
}

export { addDays };
