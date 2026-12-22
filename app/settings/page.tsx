import { lockMode } from "@/lib/lock";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { PushButton } from "@/components/PushButton";
import { Badge, Body, Card, Disclaimer, H2, Main, Masthead, MemoNote } from "@/components/ui";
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

const SLOT_LABEL: Record<BriefSlot, string> = { "0730": "아침 노트(상세)", "0910": "핵심 브리핑 1", "1200": "핵심 브리핑 2", "1700": "장마감 회고" };

/** 새 화면: 설정 — 브리핑 시간, 알림, 추적 섹터 관리, 섹터 교체 후보, 관심 종목, 데이터 연결 */
export default async function Settings({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; kakao?: string; push?: string }> }) {
  const sp = await searchParams;
  const store = getStore();
  const [settings, phaseIn, kakaoOn, diary] = await Promise.all([store.getSettings(), getPhaseInputs(), kakaoConnected(), store.listDiary(5)]);
  const { phase } = estimatePhase(phaseIn);
  const review = sectorReview(SAMPLE_QUARTER_RETURNS, settings.trackedSectors, phase);
  const status = [
    { name: "한국투자증권", on: kisConfigured(), what: "지수·종목 시세, 원달러, 휴장일" },
    { name: "미국 경제 지표 FRED", on: fredConfigured(), what: "빅스, CPI, PPI, 미국 금리, 달러 인덱스" },
    { name: "저장소 Supabase", on: store.kind === "supabase", what: store.kind === "supabase" ? "데이터 저장 중" : "지금은 이 컴퓨터에만 저장" },
    { name: "휴대폰 알림", on: pushConfigured(), what: "브리핑 알림" },
    { name: "카카오", on: kakaoConfigured(), what: kakaoOn ? "나에게 보내기 연결됨" : "나에게 보내기" },
  ];
  const notWatched = STOCKS.filter((s) => !settings.watchlist.includes(s.code));

  return (
    <>
      <Masthead date={koreanDate(todayKst())} title="설정" side={`${settings.displayName} 님`} />
      <Main top={22}>
        <section id="times" className="flex scroll-mt-4 flex-col gap-3">
          <H2>브리핑 시간과 이름</H2>
          {sp.saved === "times" ? <Body size={13} className="text-up-ink">저장했어요.</Body> : null}
          <form action={saveTimes} className="flex flex-col gap-3">
            <Card className="flex flex-col px-[18px] py-1">
              {(["0730", "0910", "1200", "1700"] as BriefSlot[]).map((k) => (
                <label key={k} className="flex min-h-16 items-center justify-between gap-3 border-b border-line-soft text-base">
                  {SLOT_LABEL[k]}
                  <input name={k} type="time" required defaultValue={settings.briefTimes[k]} className="field field-time" />
                </label>
              ))}
              <label className="flex min-h-16 items-center justify-between gap-3 text-base">
                <span className="shrink-0">부를 이름</span>
                <input name="name" maxLength={12} autoComplete="off" defaultValue={settings.displayName} className="field max-w-[160px] text-right" />
              </label>
            </Card>
            <button type="submit" className="btn btn-outline w-full">
              저장하기
            </button>
          </form>
          <Body size={12}>알림은 한국 증시가 열리는 날 07:30 · 09:10 · 12:00 · 17:00에 와요. 여기서 시간을 바꾸면 화면에 보이는 시간만 바뀌고, 알림 시각은 그대로예요.</Body>
        </section>

        <section id="notify" className="flex scroll-mt-4 flex-col gap-3">
          <H2>알림</H2>
          <Card className="flex flex-col gap-3 p-[18px]">
            <span className="text-base font-bold">휴대폰 알림</span>
            <Body size={13}>아이폰은 홈 화면에 추가한 앱에서 켤 수 있어요.</Body>
            <PushButton variant="outline" />
            <form action="/api/push/test" method="post" className="flex flex-col gap-2">
              <button type="submit" className="btn btn-soft w-full">
                테스트 알림 보내기
              </button>
              {sp.push ? <span role="status" className="text-xs text-muted">{sp.push}</span> : null}
            </form>
          </Card>
          <Card className="flex flex-col gap-3 p-[18px]">
            <div className="flex items-center justify-between">
              <span className="text-base font-bold">카카오톡 나에게 보내기</span>
              <Badge tone={kakaoOn ? "up" : "plain"}>{kakaoOn ? "연결됨" : "연결 안 됨"}</Badge>
            </div>
            {sp.kakao ? <Body size={13}>{sp.kakao}</Body> : null}
            {!kakaoConfigured() ? <Body size={13}>아직 카카오 키가 없어서 연결할 수 없어요.</Body> : null}
            <div className="flex flex-col gap-2">
              <a href="/api/kakao/login" className={`btn w-full ${kakaoOn ? "order-2 btn-outline" : "btn-solid hover:text-paper"}`}>
                {kakaoOn ? "다시 연결하기" : "카카오톡 연결하기"}
              </a>
              {kakaoOn ? (
                <form action="/api/kakao/send" method="post">
                  <button type="submit" className="btn btn-soft w-full">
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
                <label key={s.id} className="flex min-h-12 items-center gap-[10px] rounded-xl bg-card px-3 text-sm has-checked:font-bold">
                  <input type="checkbox" name="sectors" value={s.id} defaultChecked={settings.trackedSectors.includes(s.id)} className="size-5 shrink-0 accent-accent" />
                  {s.name}
                </label>
              ))}
              {EXCLUDED_SECTORS.map((n) => (
                <span key={n} className="col-span-2 text-xs text-muted">
                  {n}는 이 노트에서 다루지 않아요.
                </span>
              ))}
            </div>
            <button type="submit" className="btn btn-outline w-full">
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
                  <button type="submit" className="min-h-11 cursor-pointer border-0 bg-transparent pl-4 font-[inherit] text-sm text-down-ink">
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
              <select id="add-code" name="code" className="field">
                {notWatched.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.market === "KR" ? "한국" : "미국"})
                  </option>
                ))}
              </select>
              <button type="submit" className="btn btn-solid shrink-0">
                추가
              </button>
            </form>
          ) : null}
          <Body size={12} className="mt-1">
            지금은 준비된 대표 종목 중에서 고를 수 있어요.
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
              <Badge tone={s.on ? "up" : "plain"}>{s.on ? "연결됨" : "연결 안 됨"}</Badge>
            </div>
          ))}
          <Body size={12} className="mt-1">
            뉴스, 한국 기준금리, 분기별 섹터 수익률은 아직 샘플이에요. 샘플이 섞인 화면에는 맨 위에 표시가 붙어요. 달러 인덱스는 여러 나라 돈과 비교한 값이라, 뉴스에서 보는 숫자(100 안팎)보다 크게 나와요.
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
          <form action="/api/lock" method="post" className="flex flex-col gap-2">
            <input type="hidden" name="intent" value="lock" />
            <button type="submit" className="btn btn-outline w-full">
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
