import { lockMode } from "@/lib/lock";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { PushButton } from "@/components/PushButton";
import { Badge, BackLink, Body, Card, Disclaimer, H2, Main, Masthead, MemoNote } from "@/components/ui";
import { fredConfigured } from "@/lib/data/fred";
import { kisConfigured } from "@/lib/data/kis";
import { getPhaseInputs } from "@/lib/data";
import { estimatePhase, MAX_TRACKED_SECTORS, sectorReview } from "@/lib/brief/rules";
import { signedPp } from "@/lib/brief/text";
import { kakaoConfigured, kakaoConnected } from "@/lib/notify/kakao";
import { pushConfigured } from "@/lib/notify/push";
import { EXCLUDED_SECTORS, SAMPLE_QUARTER_RETURNS, SECTORS, STOCKS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";
import { koreanDate, todayKst } from "@/lib/time";
import type { BriefSlot } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "설정 · 아침 시장 노트" };

async function saveTimes(formData: FormData) {
  "use server";
  const store = getStore();
  const cur = await store.getSettings();
  const times = { ...cur.briefTimes };
  for (const k of ["0730", "0910", "1200", "1700"] as BriefSlot[]) {
    const v = String(formData.get(k) ?? "");
    if (/^\d{2}:\d{2}$/.test(v)) times[k] = v;
  }
  await store.saveSettings({ briefTimes: times, displayName: String(formData.get("name") || cur.displayName) });
  revalidatePath("/", "layout");
  redirect("/settings?saved=times#times");
}

async function saveSectors(formData: FormData) {
  "use server";
  const ids = formData.getAll("sectors").map(String).filter((id) => SECTORS.some((s) => s.id === id));
  if (ids.length === 0 || ids.length > MAX_TRACKED_SECTORS) redirect("/settings?error=sectors#sectors");
  await getStore().saveSettings({ trackedSectors: ids });
  revalidatePath("/", "layout");
  redirect("/settings?saved=sectors#sectors");
}

const field = "box-border w-full min-h-11 rounded-xl border border-line bg-card px-[14px] py-2 font-[inherit] text-base text-ink";
const SLOT_LABEL: Record<BriefSlot, string> = { "0730": "아침 노트(상세)", "0910": "핵심 브리핑 1", "1200": "핵심 브리핑 2", "1700": "장마감 회고" };

/** 새 화면: 설정 — 브리핑 시간, 알림, 추적 섹터 관리, 섹터 교체 후보, 관심 종목, 데이터 연결 */
export default async function Settings({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; kakao?: string; push?: string }> }) {
  const sp = await searchParams;
  const store = getStore();
  const [settings, phaseIn, kakaoOn, diary] = await Promise.all([store.getSettings(), getPhaseInputs(), kakaoConnected(), store.listDiary(5)]);
  const { phase } = estimatePhase(phaseIn);
  const review = sectorReview(SAMPLE_QUARTER_RETURNS, settings.trackedSectors, phase);
  const status = [
    { name: "한국투자증권 KIS", on: kisConfigured(), what: "지수·종목 시세, 원달러, 휴장일" },
    { name: "FRED", on: fredConfigured(), what: "빅스, CPI, PPI, 미국 금리, 달러 인덱스" },
    { name: "Supabase", on: store.kind === "supabase", what: store.kind === "supabase" ? "데이터 저장 중" : "지금은 이 컴퓨터의 .data 폴더에 저장" },
    { name: "웹 푸시(VAPID)", on: pushConfigured(), what: "브리핑 알림" },
    { name: "카카오", on: kakaoConfigured(), what: kakaoOn ? "나에게 보내기 연결됨" : "나에게 보내기" },
  ];
  const notWatched = STOCKS.filter((s) => !settings.watchlist.includes(s.code));

  return (
    <>
      <Masthead date={koreanDate(todayKst())} title="설정" side={`${settings.displayName} 님`} />
      <Main top={22}>
        <BackLink href="/note" label="노트" />

        <section id="times" className="flex scroll-mt-4 flex-col gap-3">
          <H2>브리핑 시간</H2>
          {sp.saved === "times" ? <Body size={13} className="text-up-ink">저장했어요.</Body> : null}
          <form action={saveTimes} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              {(["0730", "0910", "1200", "1700"] as BriefSlot[]).map((k) => (
                <label key={k} className="flex flex-col gap-1 text-sm text-ink-2">
                  {SLOT_LABEL[k]}
                  <input name={k} type="time" defaultValue={settings.briefTimes[k]} className={field} />
                </label>
              ))}
            </div>
            <label className="flex flex-col gap-1 text-sm text-ink-2">
              부를 이름
              <input name="name" defaultValue={settings.displayName} className={field} />
            </label>
            <button type="submit" className="min-h-11 cursor-pointer self-start rounded-full border border-ink bg-transparent px-4 font-[inherit] text-sm font-bold text-ink">
              시간 저장
            </button>
          </form>
          <Body size={12}>
            화면에 보이는 시간이에요. 자동 생성·알림 시각은 vercel.json 의 Cron 일정(평일 07:30 · 09:10 · 12:00 · 17:00, 한국 휴장일 제외)을 따르니, 시간을 바꾸면 그 파일도 함께 바꿔 주세요.
          </Body>
        </section>

        <section id="notify" className="flex scroll-mt-4 flex-col gap-3">
          <H2>알림</H2>
          <Card className="flex flex-col gap-3 p-[18px]">
            <span className="text-base font-bold">웹 푸시</span>
            <Body size={13}>홈 화면에 추가한 앱에서 눌러야 해요 (아이폰은 iOS 16.4 이상).</Body>
            <PushButton variant="outline" />
            <form action="/api/push/test" method="post">
              <button type="submit" className="min-h-11 cursor-pointer rounded-full border-0 bg-track px-4 font-[inherit] text-sm font-bold text-ink">
                테스트 알림 보내기
              </button>
              {sp.push ? <span className="ml-2 text-xs text-muted">{sp.push}</span> : null}
            </form>
          </Card>
          <Card className="flex flex-col gap-3 p-[18px]">
            <div className="flex items-center justify-between">
              <span className="text-base font-bold">카카오톡 나에게 보내기</span>
              <Badge tone={kakaoOn ? "up" : "plain"}>{kakaoOn ? "연결됨" : "연결 안 됨"}</Badge>
            </div>
            {sp.kakao ? <Body size={13}>{sp.kakao}</Body> : null}
            {!kakaoConfigured() ? <Body size={13}>.env.local 에 KAKAO_REST_API_KEY 를 넣으면 연결할 수 있어요.</Body> : null}
            <div className="flex flex-wrap gap-2">
              <a href="/api/kakao/login" className="flex min-h-11 items-center rounded-full border border-ink px-4 text-sm font-bold text-ink no-underline">
                {kakaoOn ? "다시 연결하기" : "카카오톡 연결하기"}
              </a>
              {kakaoOn ? (
                <form action="/api/kakao/send" method="post">
                  <button type="submit" className="min-h-11 cursor-pointer rounded-full border-0 bg-track px-4 font-[inherit] text-sm font-bold text-ink">
                    지금 브리핑 요약 보내기
                  </button>
                </form>
              ) : null}
            </div>
          </Card>
        </section>

        <section id="sectors" className="flex scroll-mt-4 flex-col gap-3">
          <H2 right={<span className="text-muted">최대 {MAX_TRACKED_SECTORS}개</span>}>추적 섹터 관리</H2>
          {sp.saved === "sectors" ? <Body size={13} className="text-up-ink">저장했어요.</Body> : null}
          {sp.error === "sectors" ? <Body size={13} className="text-down-ink">1개 이상, {MAX_TRACKED_SECTORS}개 이하로 골라 주세요.</Body> : null}
          <form action={saveSectors} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2">
              {SECTORS.map((s) => (
                <label key={s.id} className="flex min-h-11 items-center gap-2 rounded-xl bg-card px-3 text-sm">
                  <input type="checkbox" name="sectors" value={s.id} defaultChecked={settings.trackedSectors.includes(s.id)} className="size-[18px] accent-accent" />
                  {s.name}
                </label>
              ))}
              {EXCLUDED_SECTORS.map((n) => (
                <span key={n} className="flex min-h-11 items-center gap-2 rounded-xl bg-track px-3 text-sm text-muted">
                  {n} · 운영 원칙상 제외
                </span>
              ))}
            </div>
            <button type="submit" className="min-h-11 cursor-pointer self-start rounded-full border border-ink bg-transparent px-4 font-[inherit] text-sm font-bold text-ink">
              섹터 저장
            </button>
          </form>
        </section>

        <section id="review" className="flex scroll-mt-4 flex-col gap-3">
          <H2 right={<span className="text-muted">분기마다 · 샘플 수익률</span>}>섹터 교체 후보</H2>
          <Body size={13}>최근 2분기 동안 코스피보다 계속 약했던 추적 섹터(교체 후보)와, 계속 강했던 추적하지 않는 섹터(추가 후보)예요. 지금 국면({phase})에 맞는지도 함께 봐요. 바꿀지는 직접 정해요.</Body>
          {review.length ? (
            review.map((r) => (
              <Link key={r.sectorId + r.type} href={`/sector/${r.sectorId}`} className="flex items-center justify-between gap-2 rounded-xl bg-card px-[14px] py-3 no-underline">
                <span className="flex flex-col gap-[2px]">
                  <span className="text-base font-bold">{r.name}</span>
                  <span className="text-xs text-muted">
                    {r.quarters.map((q) => `${q.quarter.replace("-", " ")} ${signedPp(q.relPct)}`).join(" · ")} · 국면 {r.phaseFit ? "맞음" : "안 맞음"}
                  </span>
                </span>
                <Badge tone={r.type === "교체 후보" ? "down" : "up"}>{r.type}</Badge>
              </Link>
            ))
          ) : (
            <Body size={13}>이번 분기엔 후보가 없어요.</Body>
          )}
        </section>

        <section id="watchlist" className="flex scroll-mt-4 flex-col gap-1">
          <H2>관심 종목</H2>
          {settings.watchlist.map((code) => {
            const s = STOCKS.find((x) => x.code === code);
            return (
              <div key={code} className="flex items-center justify-between gap-2 border-b border-line-soft py-2">
                <Link href={`/stock/${code}`} className="text-base font-bold no-underline">
                  {s?.name ?? code} <span className="text-xs font-normal text-muted">{code}</span>
                </Link>
                <form action="/api/watchlist" method="post">
                  <input type="hidden" name="code" value={code} />
                  <input type="hidden" name="op" value="remove" />
                  <input type="hidden" name="back" value="/settings#watchlist" />
                  <button type="submit" className="min-h-11 cursor-pointer rounded-full border-0 bg-transparent px-3 font-[inherit] text-sm text-down-ink">
                    빼기
                  </button>
                </form>
              </div>
            );
          })}
          {notWatched.length ? (
            <form action="/api/watchlist" method="post" className="mt-2 flex gap-2">
              <input type="hidden" name="op" value="add" />
              <input type="hidden" name="back" value="/settings#watchlist" />
              <label className="sr-only" htmlFor="add-code">
                추가할 종목
              </label>
              <select id="add-code" name="code" className={field}>
                {notWatched.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.market === "KR" ? "한국" : "미국"})
                  </option>
                ))}
              </select>
              <button type="submit" className="min-h-11 shrink-0 cursor-pointer rounded-full border-0 bg-ink px-4 font-[inherit] text-sm font-bold text-paper">
                추가
              </button>
            </form>
          ) : null}
          <Body size={12} className="mt-1">
            지금은 대표 종목 목록에서 고를 수 있어요. 종목 검색은 KIS 연결 뒤 4단계에서 붙일 예정이에요.
          </Body>
        </section>

        <section id="data" className="flex scroll-mt-4 flex-col gap-1">
          <H2>데이터 연결</H2>
          {status.map((s) => (
            <div key={s.name} className="flex items-center justify-between gap-2 border-b border-line-soft py-3">
              <span className="flex flex-col gap-[2px]">
                <span className="text-base font-bold">{s.name}</span>
                <span className="text-xs text-muted">{s.what}</span>
              </span>
              <Badge tone={s.on ? "up" : "plain"}>{s.on ? "연결됨" : "키 없음"}</Badge>
            </div>
          ))}
          <Body size={12} className="mt-1">
            키는 .env.local 에만 넣어요. 키가 없는 항목은 샘플 데이터로 보여 주고, 화면 위에 &apos;샘플 데이터&apos; 표시가 붙어요. 달러 인덱스는 FRED의 광의 달러지수(DTWEXBGS)를 써서 흔히 보는 DXY(100 안팎)와 숫자 크기가 달라요.
          </Body>
        </section>

        {diary.length ? (
          <MemoNote label="최근 투자 일기">
            {diary.map((d) => (
              <p key={d.date} className="m-0">
                {d.date.slice(5).replace("-", "/")} · {d.body}
              </p>
            ))}
          </MemoNote>
        ) : null}

        {lockMode() === "on" ? (
          <form action="/api/lock" method="post" className="flex flex-col items-start gap-2">
            <input type="hidden" name="intent" value="lock" />
            <button type="submit" className="min-h-11 cursor-pointer rounded-full border border-ink bg-transparent px-[18px] font-[inherit] text-sm font-bold text-ink">
              이 기기 잠그기
            </button>
          </form>
        ) : null}

        <Disclaimer />
      </Main>
      <BottomNav />
    </>
  );
}
