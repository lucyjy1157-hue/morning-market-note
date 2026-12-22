"use client";
import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

type State = "idle" | "working" | "on" | "denied" | "unsupported" | "nokey" | "error";

/** '알림 받기' 버튼. 누를 때만 권한을 요청한다 (iOS 는 홈 화면 앱에서만 가능). */
export function PushButton({ variant = "solid" }: { variant?: "solid" | "outline" }) {
  const [state, setState] = useState<State>("idle");
  const [standalone, setStandalone] = useState(true);
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setStandalone(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    if (!ok) return setState("unsupported");
    if (Notification.permission === "denied") return setState("denied");
    navigator.serviceWorker.getRegistration().then((reg) => reg?.pushManager.getSubscription()).then((s) => s && setState("on"));
  }, []);

  async function subscribe() {
    if (!key) return setState("nokey");
    setState("working");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "idle");
      if (!(await navigator.serviceWorker.getRegistration())) await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) });
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub) });
      setState(res.ok ? "on" : "error");
    } catch {
      setState("error");
    }
  }

  const label: Record<State, string> = {
    idle: "알림 받기",
    working: "설정하는 중…",
    on: "알림을 받고 있어요",
    denied: "이 기기에서 알림이 막혀 있어요",
    unsupported: "이 브라우저는 알림을 지원하지 않아요",
    nokey: "알림 키가 아직 없어요",
    error: "다시 시도해 주세요",
  };
  const help: Partial<Record<State, string>> = {
    unsupported: standalone ? undefined : "아이폰은 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요.",
    denied: "휴대폰은 설정 → 알림 → 시장 노트에서, 컴퓨터는 브라우저의 사이트 설정에서 알림을 허용해 주세요.",
    nokey: "알림 키가 서버에 없어서 아직 켤 수 없어요.",
  };
  const base = "min-h-12 w-full rounded-full font-[inherit] text-md font-bold cursor-pointer disabled:cursor-default disabled:border disabled:border-line disabled:bg-track disabled:text-ink-2";
  const v = variant === "solid" ? "border-0 bg-ink text-paper" : "border border-ink bg-transparent text-ink";
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={subscribe} disabled={state === "on" || state === "working" || state === "unsupported" || state === "denied"} className={`${base} ${v}`}>
        {label[state]}
      </button>
      {help[state] ? <p className="m-0 text-xs leading-[1.6] text-muted">{help[state]}</p> : null}
    </div>
  );
}
