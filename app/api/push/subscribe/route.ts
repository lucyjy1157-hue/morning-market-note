import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function POST(req: Request) {
  const sub = (await req.json()) as { endpoint?: string; keys?: { p256dh: string; auth: string } };
  if (!sub.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const store = getStore();
  await store.addPushSub({ endpoint: sub.endpoint, keys: sub.keys });
  await store.saveSettings({ pushEnabled: true });
  return NextResponse.json({ ok: true });
}
