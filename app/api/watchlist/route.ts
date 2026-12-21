import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { STOCKS } from "@/lib/sample-data";
import { getStore } from "@/lib/store";

/** 관심 종목 추가·삭제 (폼 POST 후 원래 화면으로 돌아감) */
export async function POST(req: Request) {
  const form = await req.formData();
  const code = String(form.get("code") ?? "");
  const op = form.get("op");
  const back = String(form.get("back") ?? "/settings#watchlist");
  const safeBack = back.startsWith("/") && !back.startsWith("//") ? back : "/settings";
  if (STOCKS.some((s) => s.code === code)) {
    const store = getStore();
    const { watchlist } = await store.getSettings();
    const next = op === "remove" ? watchlist.filter((c) => c !== code) : [...new Set([...watchlist, code])];
    await store.saveSettings({ watchlist: next });
    revalidatePath("/", "layout");
  }
  return NextResponse.redirect(new URL(safeBack, req.url), 303);
}
