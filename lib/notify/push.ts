import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { getStore } from "../store";

export function pushConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

/** 저장된 모든 구독에 웹 푸시를 보낸다. 만료된 구독(404·410)은 지운다. */
export async function sendPushToAll(payload: { title: string; body: string; url: string }) {
  if (!pushConfigured()) return { sent: 0, skipped: "VAPID 키 없음" };
  setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:owner@example.com",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  const store = getStore();
  const subs = await store.listPushSubs();
  let sent = 0;
  for (const s of subs) {
    try {
      await sendNotification(s, JSON.stringify(payload), { TTL: 60 * 60 });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await store.removePushSub(s.endpoint);
      else console.warn("[push] 전송 실패", code);
    }
  }
  return { sent };
}
