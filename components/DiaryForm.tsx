"use client";
import { useState } from "react";

export function DiaryForm({ date, initial }: { date: string; initial: string }) {
  const [body, setBody] = useState(initial);
  const [status, setStatus] = useState<"" | "saving" | "saved" | "error">("");
  async function save() {
    setStatus("saving");
    const res = await fetch("/api/diary", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ date, body }) });
    setStatus(res.ok ? "saved" : "error");
  }
  return (
    <div className="flex flex-col gap-2">
      <textarea
        id="diary"
        rows={3}
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
          setStatus("");
        }}
        placeholder="예: 환율이 오르니 외국인이 팔았다"
        className="box-border w-full resize-y rounded-xl border border-line bg-card px-[14px] py-3 font-[inherit] text-base leading-[1.6] text-ink"
      />
      <div className="flex items-center gap-3">
        <button type="button" onClick={save} className="min-h-11 cursor-pointer rounded-full border border-ink bg-transparent px-4 font-[inherit] text-sm font-bold text-ink">
          일기 저장
        </button>
        <span className="text-xs text-muted" aria-live="polite">
          {status === "saving" ? "저장하는 중…" : status === "saved" ? "저장했어요" : status === "error" ? "저장하지 못했어요" : ""}
        </span>
      </div>
    </div>
  );
}
