import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function POST(req: Request) {
  const { date, body } = (await req.json()) as { date?: string; body?: string };
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || typeof body !== "string" || body.length > 2000) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  await getStore().saveDiary({ date, body });
  return NextResponse.json({ ok: true });
}
