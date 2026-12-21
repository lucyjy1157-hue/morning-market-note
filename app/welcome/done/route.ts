import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET(req: Request) {
  await getStore().saveSettings({ onboarded: true });
  return NextResponse.redirect(new URL("/note", req.url));
}
