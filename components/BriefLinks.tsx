import Link from "next/link";

const LINKS = [
  { href: "/note", label: "07:30 아침", key: "0730" },
  { href: "/note/quick?slot=0910", label: "09:10 핵심", key: "0910" },
  { href: "/note/quick?slot=1200", label: "12:00 핵심", key: "1200" },
  { href: "/note/closing", label: "17:00 회고", key: "1700" },
];

/** 다른 시간 브리핑으로 가는 작은 링크 줄 (디자인에 없는 보조 요소) */
export function BriefLinks({ current }: { current: string }) {
  return (
    <nav aria-label="다른 브리핑" className="flex flex-wrap gap-2">
      {LINKS.filter((l) => l.key !== current).map((l) => (
        <Link key={l.key} href={l.href} className="flex min-h-9 items-center rounded-full bg-track px-3 text-xs font-bold text-ink-2 no-underline">
          {l.label}
        </Link>
      ))}
      <Link href="/settings" className="flex min-h-9 items-center rounded-full bg-track px-3 text-xs font-bold text-ink-2 no-underline">
        설정
      </Link>
    </nav>
  );
}
