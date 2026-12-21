"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/note", label: "노트", match: ["/note"] },
  { href: "/dashboard", label: "대시보드", match: ["/dashboard", "/sector", "/stock"] },
  { href: "/calendar", label: "캘린더", match: ["/calendar"] },
  { href: "/goals", label: "목표", match: ["/goals"] },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="주요 메뉴" className="safe-bottom sticky bottom-0 z-20 mt-auto grid grid-cols-4 border-t border-line bg-card">
      {TABS.map((t) => {
        const on = t.match.some((m) => path === m || path.startsWith(`${m}/`));
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex min-h-14 items-center justify-center text-xs no-underline ${on ? "font-bold text-ink" : "text-muted"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
