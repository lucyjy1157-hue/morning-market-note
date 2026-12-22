"use client";
import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

/** 푸시 서버가 답하지 않을 때 '설정하는 중'에 갇히지 않게 한다 */
function within<T>(p: Promise<T>, ms = 20000): Promise<T> {
  return Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
}

type State = "idle" | "working" | "on" | "denied" | "install" | "unsupported" | "nokey" | "error";

/** 브리핑 알림 버튼. 사파리 메뉴의 '알림 받기'(페이지 변화 감시)와 헷갈리지 않게 이름을 다르게 쓴다. 누를 때만 권한을 요청한다 (iOS 는 홈 화면 앱에서만 가능). */
export function PushButton({ variant = "solid", hideSteps = false }: { variant?: "solid" | "outline"; hideSteps?: boolean }) {
  const [state, setState] = useState<State>("idle");
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const app = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (ios && !app) return setState("install");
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
      const reg = await within(navigator.serviceWorker.ready);
      const sub = await within(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
      const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(sub) });
      setState(res.ok ? "on" : "error");
    } catch {
      setState("error");
    }
  }

  const label: Record<State, string> = {
    idle: "브리핑 알림 켜기",
    working: "설정하는 중…",
    on: "브리핑 알림을 받고 있어요",
    denied: "이 기기에서 알림이 막혀 있어요",
    install: "",
    unsupported: "이 브라우저는 알림을 지원하지 않아요",
    nokey: "알림 키가 아직 없어요",
    error: "다시 켜기",
  };
  const help: Partial<Record<State, string>> = {
    error: "알림을 켜지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.",
    unsupported: "아이폰은 iOS 16.4 이상이어야 해요. 설정 → 일반 → 소프트웨어 업데이트를 확인해 주세요.",
    denied: "휴대폰은 설정 → 알림 → 시장 노트에서, 컴퓨터는 브라우저의 사이트 설정에서 알림을 허용해 주세요.",
    nokey: "알림 키가 서버에 없어서 아직 켤 수 없어요.",
  };
  const base = "min-h-12 w-full rounded-full font-[inherit] text-md font-bold cursor-pointer disabled:cursor-default disabled:border disabled:border-line disabled:bg-track disabled:text-ink-2";
  const v = variant === "solid" ? "border-0 bg-ink text-paper" : "border border-ink bg-transparent text-ink";
  if (state === "install") return hideSteps ? null : <InstallSteps />;
  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={subscribe} disabled={state === "on" || state === "working" || state === "unsupported" || state === "denied"} className={`${base} ${v}`}>
        {label[state]}
      </button>
      {help[state] ? <p className="m-0 text-xs leading-[1.6] text-muted">{help[state]}</p> : null}
    </div>
  );
}

/** 아이폰 사파리에서 열었을 때: 알림은 홈 화면 앱에서만 되므로 추가하는 순서를 보여 준다 */
function InstallSteps() {
  const steps = [
    <>
      주소창 왼쪽의 <b>≡</b>를 누르고 <b>공유</b>를 골라요. 아래쪽에 공유 버튼이 보이면 그걸 눌러도 돼요.
    </>,
    <>
      맨 아래 <b>더 보기(∨)</b>를 눌러 목록을 펼치고 <b>홈 화면에 추가</b>를 골라요. ‘웹 앱으로 열기’는 켠 채로 <b>추가</b>를 눌러요.
    </>,
    <>
      홈 화면의 <b>시장 노트</b> 아이콘으로 열고, 설정에서 <b>브리핑 알림 켜기</b>를 눌러 <b>허용</b>해요.
    </>,
  ];
  return (
    <div className="flex flex-col gap-3 rounded-[14px] bg-track p-4">
      <p className="m-0 text-base font-bold">지금은 사파리로 보고 있어요</p>
      <p className="m-0 text-sm leading-[1.6] text-ink-2">아이폰은 홈 화면에 추가한 앱에서만 알림을 켤 수 있어요.</p>
      <ol className="m-0 flex list-none flex-col gap-[10px] p-0">
        {steps.map((t, i) => (
          <li key={i} className="flex gap-[10px] text-sm leading-[1.6]">
            <span className="mt-px flex size-[22px] shrink-0 items-center justify-center rounded-full bg-ink text-2xs font-bold text-paper">{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
      <p className="m-0 text-xs leading-[1.6] text-muted">사파리 메뉴에 있는 ‘알림 받기’는 다른 기능이라 누르지 않아도 돼요.</p>
    </div>
  );
}
