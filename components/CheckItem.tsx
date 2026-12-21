"use client";
import { useEffect, useState } from "react";

/** 개장 전 체크 — 체크 상태는 이 기기에 날짜별로 저장 */
export function CheckItem({ id, children }: { id: string; children: React.ReactNode }) {
  const [checked, setChecked] = useState(false);
  useEffect(() => setChecked(localStorage.getItem(id) === "1"), [id]);
  return (
    <label className="flex min-h-8 cursor-pointer items-start gap-3 text-base leading-[1.6]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => {
          setChecked(e.target.checked);
          localStorage.setItem(id, e.target.checked ? "1" : "0");
        }}
        className="mt-[3px] size-[18px] shrink-0 accent-accent"
      />
      <span>{children}</span>
    </label>
  );
}
