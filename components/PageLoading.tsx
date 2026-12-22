/** 실제 시세를 모으는 몇 초 동안 보이는 화면 */
export default function PageLoading() {
  return (
    <main role="status" className="flex min-h-dvh flex-col gap-3 px-[22px] pt-10">
      <span className="font-serif text-h2 font-bold">시세를 모으는 중이에요</span>
      <span className="text-sm leading-[1.7] text-ink-2">지수와 종목을 하나씩 확인하고 있어요. 몇 초만 기다려 주세요.</span>
    </main>
  );
}
