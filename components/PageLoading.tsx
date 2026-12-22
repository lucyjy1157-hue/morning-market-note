import { BottomNav } from "./BottomNav";

/** 실제 시세를 모으는 몇 초 동안 보이는 화면. 아래 메뉴는 그대로 둔다. */
export default function PageLoading() {
  return (
    <>
      <main role="status" className="flex flex-1 flex-col items-center justify-center gap-3 px-[22px] text-center">
        <span aria-hidden="true" className="size-7 animate-spin rounded-full border-[3px] border-line border-t-accent motion-reduce:animate-none" />
        <span className="font-serif text-h2 font-bold">시세를 모으는 중이에요</span>
        <span className="text-sm leading-[1.7] text-ink-2">처음 열 때는 10초쯤 걸려요.</span>
      </main>
      <BottomNav />
    </>
  );
}
