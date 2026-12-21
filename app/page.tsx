import { redirect } from "next/navigation";
import { getStore } from "@/lib/store";
import { hhmmKst, isWeekend, todayKst } from "@/lib/time";

export const dynamic = "force-dynamic";

/** 첫 방문이면 시작 안내, 아니면 지금 시각에 맞는 브리핑으로 */
export default async function Home() {
  const settings = await getStore().getSettings();
  if (!settings.onboarded) redirect("/welcome");
  const t = hhmmKst();
  const bt = settings.briefTimes;
  if (isWeekend(todayKst()) || t < bt["0910"]) redirect("/note");
  if (t < bt["1200"]) redirect("/note/quick?slot=0910");
  if (t < bt["1700"]) redirect("/note/quick?slot=1200");
  redirect("/note/closing");
}
