import Link from "next/link";

/** 샘플 숫자가 진짜 시세로 오해되지 않도록 화면 맨 위에 붙는 표시. API 가 연결되면 사라진다. */
export function SampleBanner({ parts, show }: { parts: string[]; show: boolean }) {
  if (!show) return null;
  const all = parts.length >= 6;
  return (
    <div role="note" className="flex items-center justify-between gap-3 bg-ink px-[22px] text-2xs leading-[1.5] text-paper">
      <span className="py-2">
        <b className="mr-1 rounded-full bg-marker px-2 py-[2px] text-ink">샘플 데이터</b>
        {all ? "실제 시세가 아니에요. API를 연결하면 사라져요." : `샘플로 채운 항목: ${parts.join(", ")}`}
      </span>
      <Link href="/settings#data" className="flex min-h-11 shrink-0 items-center text-paper underline">
        자세히
      </Link>
    </div>
  );
}
