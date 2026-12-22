"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/note", label: "노트", match: ["/note"] },
  { href: "/dashboard", label: "대시보드", match: ["/dashboard", "/sector", "/stock"] },
  { href: "/calendar", label: "캘린더", match: ["/calendar"] },
  { href: "/goals", label: "목표", match: ["/goals"] },
  { href: "/settings", label: "설정", match: ["/settings"] },
];

const ICONS: Record<string, string> = {
  "/note": "M6 3.5h9l3.5 3.5v13.5H6zM15 3.5V7h3.5M9 11.5h6.5M9 15.5h6.5",
  "/dashboard": "M4 20h16M7 20v-7M12 20V5M17 20v-10",
  "/calendar": "M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5v4M15.5 3.5v4",
  "/goals": "M6 21V4M6 4.5h11.5l-2.5 4 2.5 4H6",
  "/settings": "M4 7.5h8M16.5 7.5H20M4 16.5h3.5M12 16.5h8M14.25 5.25a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5zM9.75 14.25a2.25 2.25 0 1 1 0 4.5 2.25 2.25 0 0 1 0-4.5z",
};

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="주요 메뉴" className="safe-bottom sticky bottom-0 z-20 mt-auto grid grid-cols-5 border-t border-line bg-card">
      {TABS.map((t) => {
        const on = t.match.some((m) => path === m || path.startsWith(`${m}/`));
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-15 flex-col items-center justify-center gap-1 text-2xs no-underline ${on ? "font-bold text-ink" : "text-muted"}`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2 : 1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={ICONS[t.href]} />
            </svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
