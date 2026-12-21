import Link from "next/link";
import { PushButton } from "@/components/PushButton";
import { Mark } from "@/components/ui";
import { SECTORS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "처음 시작 안내 · 아침 시장 노트" };

/** design/Onboarding.dc.html */
export default async function Welcome() {
  const settings = await getStore().getSettings();
  const tracked = SECTORS.filter((s) => settings.trackedSectors.includes(s.id)).map((s) => s.name);
  const bt = settings.briefTimes;
  const rows = [
    { href: "/note", time: bt["0730"], label: "아침 노트 · 상세" },
    { href: "/note/quick?slot=0910", time: `${bt["0910"]} · ${bt["1200"]}`, label: "핵심 브리핑 · 1분" },
    { href: "/note/closing", time: bt["1700"], label: "장마감 회고" },
  ];
  return (
    <div className="flex min-h-dvh flex-col gap-[30px] px-[22px] pt-10 pb-8">
      <header className="flex flex-col gap-[14px]">
        <span className="text-xs font-bold text-accent">처음 오셨네요</span>
        <h1 className="m-0 font-serif text-title leading-[1.35] font-black tracking-[-0.02em]">
          매일 아침, <Mark>시장 노트</Mark>가 도착해요
        </h1>
        <p className="m-0 text-md leading-[1.7] text-ink-2">지표, 일정, 작년 기록을 엮어서 오늘 시장을 쉽게 풀어 드려요. 시작하기 전에 세 가지만 해 주세요.</p>
      </header>

      <section className="flex flex-col gap-1 rounded-[18px] bg-card px-[18px] py-2">
        {rows.map((r, i) => (
          <Link key={r.href} href={r.href} className={`flex items-center justify-between py-3 no-underline ${i < rows.length - 1 ? "border-b border-line-soft" : ""}`}>
            <span className="text-base font-bold">{r.time}</span>
            <span className="text-sm text-ink-2">{r.label}</span>
          </Link>
        ))}
      </section>

      <ol className="m-0 flex list-none flex-col gap-[22px] p-0">
        <li className="flex gap-[14px]">
          <span className="w-[22px] shrink-0 font-serif text-step leading-none font-black text-accent">1</span>
          <div className="flex flex-col gap-2">
            <h2 className="m-0 text-lg font-bold">홈 화면에 추가하기</h2>
            <p className="m-0 text-base leading-[1.7] text-ink-2">
              사파리 아래쪽의 공유 버튼{" "}
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#22201C" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="공유" className="inline align-[-2px]">
                <path d="M8 1.5v9M5 4.5l3-3 3 3" />
                <path d="M4.5 7h-1v7.5h9V7h-1" />
              </svg>{" "}
              을 누르고 &apos;홈 화면에 추가&apos;를 고르세요. 앱처럼 열리고, 알림도 받을 수 있어요.
            </p>
          </div>
        </li>
        <li className="flex gap-[14px]">
          <span className="w-[22px] shrink-0 font-serif text-step leading-none font-black text-accent">2</span>
          <div className="flex flex-1 flex-col gap-[10px]">
            <h2 className="m-0 text-lg font-bold">알림 켜기</h2>
            <p className="m-0 text-base leading-[1.7] text-ink-2">홈 화면 아이콘으로 다시 연 다음, 아래 버튼을 눌러 주세요. 브리핑 시간마다 알려 드려요.</p>
            <PushButton />
            <p className="m-0 text-xs leading-[1.6] text-muted">&apos;허용 안 함&apos;을 누르면 다시 물어볼 수 없어요. 그럴 땐 홈 화면 아이콘을 지웠다가 다시 추가해 주세요.</p>
          </div>
        </li>
        <li className="flex gap-[14px]">
          <span className="w-[22px] shrink-0 font-serif text-step leading-none font-black text-accent">3</span>
          <div className="flex flex-1 flex-col gap-[10px]">
            <h2 className="m-0 text-lg font-bold">
              카카오톡으로도 받기 <span className="text-xs font-medium text-muted">선택</span>
            </h2>
            <p className="m-0 text-base leading-[1.7] text-ink-2">카카오 로그인 후 메시지 전송에 동의하면, 브리핑을 &apos;나와의 채팅&apos;으로 보내 드려요.</p>
            <a href="/api/kakao/login" className="flex min-h-12 items-center justify-center rounded-full border border-ink text-md font-bold text-ink no-underline">
              카카오톡 연결하기
            </a>
          </div>
        </li>
      </ol>

      <section className="memo-tilt flex flex-col gap-2 rounded-[4px_18px_18px_18px] bg-memo p-[18px]">
        <span className="text-xs font-bold text-memo-label">지켜볼 섹터</span>
        <p className="m-0 text-base leading-[1.7] text-memo-ink">
          {tracked.join(", ")}.{" "}
          <Link href="/settings#sectors" className="text-memo-ink">
            설정
          </Link>
          에서 언제든 바꿀 수 있어요.
        </p>
      </section>

      <a href="/welcome/done" className="mt-auto flex min-h-[52px] items-center justify-center rounded-full bg-accent text-lg font-bold text-white no-underline hover:text-white">
        첫 노트 보러 가기
      </a>
      <p className="m-0 mt-[-18px] text-center text-2xs leading-[1.6] text-muted">정보 제공용이며 매수·매도 권유가 아니에요.</p>
    </div>
  );
}
