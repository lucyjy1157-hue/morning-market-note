import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Mark } from "@/components/ui";
import { LOCK_COOKIE, MIN_PASSWORD, lockMode, safeNext, tokenValid } from "@/lib/lock";

export const dynamic = "force-dynamic";
export const metadata = { title: "잠금 · 아침 시장 노트" };

const ERRORS: Record<string, string> = {
  wrong: "비밀번호가 맞지 않아요. 다시 입력해 주세요.",
  many: "여러 번 틀려서 잠시 막아 두었어요. 10분 뒤에 다시 해 주세요.",
};

export default async function LockPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const mode = lockMode();
  if (mode === "off" || tokenValid((await cookies()).get(LOCK_COOKIE)?.value)) redirect(next);
  const error = typeof sp.error === "string" ? ERRORS[sp.error] : undefined;

  return (
    <main className="flex min-h-dvh flex-col gap-[30px] px-[22px] pt-10 pb-8">
      <header className="flex flex-col gap-[14px]">
        <span className="text-xs font-bold text-accent">아침 시장 노트</span>
        <h1 className="m-0 font-serif text-title leading-[1.35] font-black tracking-[-0.02em]">
          <Mark>나만 보는</Mark> 노트예요
        </h1>
        <p className="m-0 text-md leading-[1.7] text-ink-2">
          {mode === "on"
            ? "비밀번호를 한 번 입력하면 이 기기에서는 90일 동안 다시 묻지 않아요."
            : `아직 비밀번호가 없어서 잠가 두었어요. Vercel 환경 변수 APP_PASSWORD 에 ${MIN_PASSWORD}자 이상을 넣고 다시 배포해 주세요.`}
        </p>
      </header>

      {mode === "on" ? (
        <form action="/api/lock" method="post" className="flex flex-col gap-3">
          <input type="hidden" name="next" value={next} />
          <label className="flex flex-col gap-1 text-sm text-ink-2">
            비밀번호
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-describedby={error ? "lock-error" : undefined}
              className="box-border min-h-12 w-full rounded-xl border border-line bg-card px-[14px] py-2 font-[inherit] text-[16px] text-ink"
            />
          </label>
          {error ? (
            <p id="lock-error" role="alert" className="m-0 text-sm font-bold text-down-ink">
              {error}
            </p>
          ) : null}
          <button type="submit" className="min-h-12 cursor-pointer rounded-full border-0 bg-ink font-[inherit] text-base font-bold text-card">
            열기
          </button>
        </form>
      ) : null}
    </main>
  );
}
