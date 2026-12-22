// 공통 컴포넌트 — design/*.dc.html 의 반복 패턴을 그대로 옮긴 것.
import Link from "next/link";
import type { ReactNode } from "react";
import type { WeatherKind } from "@/lib/brief/rules";

/** 화면 머리: 날짜줄 · 굵은 위선 + 얇은 아래선 제목 · 인사말 */
export function Masthead({
  date,
  tag,
  title,
  side,
  subtitle,
  children,
}: {
  date: string;
  tag?: string;
  title: string;
  side?: ReactNode;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-[14px] px-[22px] pt-[26px]">
      <div className="flex items-baseline justify-between text-xs text-muted">
        <span>{date}</span>
        {tag ? <span>{tag}</span> : null}
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t-[3px] border-b border-ink pt-[10px] pb-2">
        <h1 className="m-0 font-serif text-title font-black tracking-[-0.02em]">{title}</h1>
        {side ? <span className="shrink-0 text-xs text-muted">{side}</span> : null}
      </div>
      {subtitle ? <p className="m-0 text-base text-ink-2">{subtitle}</p> : null}
      {children}
    </header>
  );
}

export function Main({ children, gap = 30, top = 20 }: { children: ReactNode; gap?: 28 | 30; top?: 20 | 22 }) {
  return (
    <main className={`flex flex-col px-[22px] pb-7 ${gap === 28 ? "gap-7" : "gap-[30px]"} ${top === 22 ? "pt-[22px]" : "pt-5"}`}>
      {children}
    </main>
  );
}

/** 섹션 제목 (세리프 18px + 아래 선) */
export function H2({ children, right }: { children: ReactNode; right?: ReactNode }) {
  if (!right)
    return <h2 className="m-0 border-b border-line pb-2 font-serif text-h2 font-bold">{children}</h2>;
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-2">
      <h2 className="m-0 font-serif text-h2 font-bold">{children}</h2>
      <span className="shrink-0 text-xs text-ink-2">{right}</span>
    </div>
  );
}

export function Eyebrow({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "muted" | "memo" }) {
  const c = tone === "accent" ? "text-accent" : tone === "memo" ? "text-memo-label" : "text-muted";
  return <span className={`text-xs font-bold ${c}`}>{children}</span>;
}

export function Mark({ children }: { children: ReactNode }) {
  return <span className="marker">{children}</span>;
}

/** 큰 한 줄 (세리프) */
export function Lead({ children, size = 23 }: { children: ReactNode; size?: 22 | 23 }) {
  return (
    <p className={`m-0 font-serif ${size === 22 ? "text-num" : "text-lead"} leading-[1.5] font-bold tracking-[-0.01em]`}>{children}</p>
  );
}

/** iOS 사파리는 '2.4원'을 소수점 뒤에서 줄바꿈한다. 소수점이 든 숫자는 단위까지 한 덩어리로 묶는다. */
function keep(c: ReactNode): ReactNode {
  if (typeof c !== "string") return c;
  return c.split(/([+−±]?[\d,]+\.\d+(?:%p|%|[가-힣]{1,3})?)/).map((s, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{s}</span> : s));
}

export function Body({ children, size = 14, className = "" }: { children: ReactNode; size?: 12 | 13 | 14; className?: string }) {
  const s = size === 12 ? "text-xs text-muted leading-[1.6]" : size === 13 ? "text-sm leading-[1.7] text-ink-2" : "text-base leading-[1.75] text-ink-2";
  return <p className={`m-0 ${s} ${className}`}>{keep(children)}</p>;
}

export function Card({ children, className = "", radius = 18 }: { children: ReactNode; className?: string; radius?: 12 | 14 | 16 | 18 }) {
  const r = { 12: "rounded-xl", 14: "rounded-[14px]", 16: "rounded-2xl", 18: "rounded-[18px]" }[radius];
  return <section className={`bg-card ${r} ${className}`}>{children}</section>;
}

/** 노란 메모지 (살짝 기울어짐) */
export function MemoNote({ label, right, children }: { label: string; right?: string; children: ReactNode }) {
  return (
    <section className="memo-tilt flex flex-col gap-2 rounded-[4px_18px_18px_18px] bg-memo p-[18px]">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold text-memo-label">{label}</span>
        {right ? <span className="text-2xs text-memo-label">{right}</span> : null}
      </div>
      <div className="text-base leading-[1.7] text-memo-ink">{children}</div>
    </section>
  );
}

/** 좌우 나란한 숫자 (간밤 미국장, 오늘 한국장) */
export function StatPair({ items }: { items: { label: string; value: string; sub: string }[] }) {
  return (
    <div className="grid grid-cols-2">
      {items.map((it, i) => (
        <div key={it.label} className={`flex flex-col gap-[2px] ${i === 0 ? "border-r border-line pr-[14px]" : "pl-[14px]"}`}>
          <span className="text-xs text-muted">{it.label}</span>
          <span className="tabular font-serif text-num font-bold">{it.value}</span>
          <span className="tabular text-sm font-bold text-muted">{it.sub}</span>
        </div>
      ))}
    </div>
  );
}

/** 작은 지표 (점선 위 2칸) */
export function MiniStat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="flex flex-col gap-[2px]">
      <span className="text-xs text-muted">{label}</span>
      <span className="tabular text-lg font-bold">{value}</span>
      {note ? <span className="text-xs text-ink-2">{note}</span> : null}
    </div>
  );
}

export function WeatherIcon({ kind }: { kind: WeatherKind }) {
  return (
    <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="#22201C" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      {kind !== "storm" ? (
        <>
          <circle cx="17" cy="17" r="7" />
          <path d="M17 4v3M17 27v3M4 17h3M27 17h3M8 8l2 2M24 24l2 2M8 26l2-2M24 10l2-2" />
        </>
      ) : null}
      {kind === "cloudy" ? <path d="M20 34h15a6 6 0 0 0 0-12 8 8 0 0 0-15 3 5 5 0 0 0 0 9z" fill="#FFFDF8" /> : null}
      {kind === "storm" ? (
        <>
          <path d="M12 28h20a7 7 0 0 0 0-14 10 10 0 0 0-19 3 6 6 0 0 0-1 11z" fill="#FFFDF8" />
          <path d="M22 30l-4 7h5l-3 6" />
        </>
      ) : null}
    </svg>
  );
}

/** 빅스 게이지: 맑음(20 미만) · 흐림 · 폭풍(30 이상) */
export function VixGauge({ kind }: { kind: WeatherKind }) {
  const on = (k: WeatherKind) => (k === kind ? "bg-ink" : "bg-line");
  return (
    <div className="flex flex-col gap-[6px]">
      <div className="grid grid-cols-[4fr_2fr_4fr] gap-1" role="img" aria-label={`빅스 구간: ${kind === "clear" ? "맑음" : kind === "cloudy" ? "흐림" : "폭풍"}`}>
        <div className={`h-[6px] rounded-[3px] ${on("clear")}`} />
        <div className={`h-[6px] rounded-[3px] ${on("cloudy")}`} />
        <div className={`h-[6px] rounded-[3px] ${on("storm")}`} />
      </div>
      <div className="grid grid-cols-[4fr_2fr_4fr] gap-1 text-2xs text-muted">
        <span>맑음 · 20 미만</span>
        <span>흐림</span>
        <span className="text-right">폭풍 · 30 이상</span>
      </div>
    </div>
  );
}

/** 코스피 대비 막대: 가운데 선이 코스피 */
export function RelBar({ rel, max }: { rel: number; max: number }) {
  const w = Math.min(50, (Math.abs(rel) / max) * 50);
  const pos = rel >= 0;
  return (
    <span className="relative block h-[10px]" aria-hidden="true">
      <span className="absolute top-[-3px] left-1/2 h-4 w-px bg-dot" />
      <span
        className={`absolute top-0 h-[10px] ${pos ? "left-1/2 rounded-[0_5px_5px_0]" : "right-1/2 rounded-[5px_0_0_5px]"} bg-line`}
        style={{ width: `${Math.max(w, rel === 0 ? 0 : 2)}%` }}
      />
    </span>
  );
}

export function Badge({ tone, children }: { tone: "up" | "down" | "plain"; children: ReactNode }) {
  const c = tone === "up" ? "bg-up-bg text-up-ink" : tone === "down" ? "bg-down-bg text-down-ink" : "bg-track text-ink-2";
  return <span className={`rounded-full px-2 py-[3px] text-2xs font-bold whitespace-nowrap ${c}`}>{children}</span>;
}

/** 세로 타임라인 */
export function Timeline({ items }: { items: { key: string; when: string; title: string; line: string; active: boolean; href: string }[] }) {
  return (
    <div className="ml-[5px] flex flex-col gap-4 border-l-2 border-line pl-4">
      {items.map((it) => (
        <Link key={it.key} href={it.href} className="relative flex flex-col gap-[3px] no-underline">
          <span
            className={`absolute top-1 left-[-23px] size-[10px] rounded-full ${it.active ? "bg-accent" : "box-border border-2 border-dot bg-paper"}`}
          />
          <span className={`text-xs font-bold ${it.active ? "text-accent" : "text-muted"}`}>{it.when}</span>
          <span className="text-md font-bold text-ink">{it.title}</span>
          <span className="text-sm leading-[1.6] text-ink-2">{it.line}</span>
        </Link>
      ))}
    </div>
  );
}

/** 목표 진행 카드 (어두운 카드) */
export function GoalCard({
  title,
  position,
  milestones,
  activeIndex,
  footer,
  action,
}: {
  title: ReactNode;
  position: number;
  milestones: string[];
  activeIndex: number;
  footer?: ReactNode;
  action?: { href: string; label: string };
}) {
  return (
    <section className="flex flex-col gap-[14px] rounded-[18px] bg-ink p-5 text-paper">
      <p className="m-0 font-serif text-h2 leading-[1.5] font-bold">{title}</p>
      <div className="h-1 rounded-sm bg-ink-2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(position * 100)}>
        <div className="h-full rounded-sm bg-marker" style={{ width: `${Math.max(2, position * 100)}%` }} />
      </div>
      <div className="grid text-right text-2xs text-night-muted" style={{ gridTemplateColumns: `repeat(${milestones.length}, 1fr)` }}>
        {milestones.map((m, i) => (
          <span key={m} className={i === activeIndex ? "font-bold text-paper" : ""}>
            {m}
          </span>
        ))}
      </div>
      {footer ? <span className="text-xs text-night-muted">{footer}</span> : null}
      {action ? (
        <Link href={action.href} className="flex min-h-11 items-center self-start rounded-full bg-paper px-4 text-sm font-bold text-ink no-underline hover:text-accent">
          {action.label}
        </Link>
      ) : null}
    </section>
  );
}

export function Disclaimer() {
  return <p className="m-0 text-2xs leading-[1.6] text-muted">정보 제공용이며 매수·매도 권유가 아니에요.</p>;
}

/** 링크형 분할 버튼 (서버 렌더링, JS 불필요) */
export function Segmented({ items, label, cols, height = 36 }: { items: { href: string; label: string; on: boolean }[]; label: string; cols: 2 | 4; height?: 36 | 40 }) {
  return (
    <div role="group" aria-label={label} className={`grid gap-1 rounded-full bg-track p-1 ${cols === 2 ? "grid-cols-2" : "grid-cols-4"}`}>
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          scroll={false}
          aria-pressed={it.on}
          aria-current={it.on ? "true" : undefined}
          className={`flex items-center justify-center rounded-full text-sm text-ink no-underline ${height === 40 ? "min-h-11" : "min-h-10"} ${it.on ? "bg-card font-bold" : "font-medium"}`}
        >
          {it.label}
        </Link>
      ))}
    </div>
  );
}

export function PillLink({ href, children, variant = "outline" }: { href: string; children: ReactNode; variant?: "outline" | "solid" | "accent" }) {
  const v =
    variant === "solid"
      ? "bg-ink text-paper hover:text-marker"
      : variant === "accent"
        ? "bg-accent text-white hover:text-white"
        : "border border-ink text-ink";
  return (
    <Link href={href} className={`flex min-h-11 items-center self-start rounded-full px-4 text-sm font-bold no-underline ${v}`}>
      {children}
    </Link>
  );
}

/** 작은 흐름선 */
export function Sparkline({ data }: { data?: number[] }) {
  if (!data || data.length < 2) {
    return (
      <svg viewBox="0 0 120 28" width="100%" height="28" aria-hidden="true">
        <path d="M0 20 L120 20" stroke="#D9CFBD" strokeWidth="1.5" strokeDasharray="3 3" fill="none" />
      </svg>
    );
  }
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => `${((i / (data.length - 1)) * 120).toFixed(1)},${(24 - ((v - min) / span) * 20).toFixed(1)}`);
  const up = data.at(-1)! >= data[0];
  return (
    <svg viewBox="0 0 120 28" width="100%" height="28" aria-hidden="true">
      <path d={`M0 ${pts[0].split(",")[1]} L120 ${pts[0].split(",")[1]}`} stroke="#D9CFBD" strokeWidth="1" strokeDasharray="3 3" fill="none" />
      <polyline points={pts.join(" ")} fill="none" stroke={up ? "#1F4A3E" : "#7A3418"} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/** 뒤로 가기 머리줄 (디자인에 없는 상세 화면용) */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="-my-3 inline-flex min-h-11 items-center gap-1 self-start pr-3 text-sm font-bold text-ink-2 no-underline">
      <span aria-hidden="true">←</span> {label}
    </Link>
  );
}
