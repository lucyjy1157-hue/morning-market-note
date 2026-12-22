import Link from "next/link";
import { josa } from "@/lib/brief/text";

/** 샘플 숫자가 진짜 시세로 오해되지 않도록 화면 맨 위에 붙는 표시. 상태 표시줄에 번지지 않게 가장자리에서 띄운 밝은 상자로 둔다. */
export function SampleBanner({ parts, show }: { parts: string[]; show: boolean }) {
  if (!show) return null;
  const all = parts.length >= 6;
  return (
    <div role="note" className="mx-[22px] mt-3 flex items-center justify-between gap-3 rounded-xl bg-track px-3 text-2xs leading-[1.5] text-ink-2">
      <span className="py-2">
        <b className="mr-[6px] rounded-full bg-marker px-2 py-[2px] whitespace-nowrap text-ink">예시</b>
        {all ? "실제 시세가 아니에요." : `${parts.join(", ")}${josa(parts.at(-1) ?? "", "은", "는")} 아직 예시 내용이에요`}
      </span>
      <Link href="/settings#data" className="flex min-h-11 shrink-0 items-center text-ink-2 underline">
        자세히
      </Link>
    </div>
  );
}
