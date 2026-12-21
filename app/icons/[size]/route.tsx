import { ImageResponse } from "next/og";
import { AppIcon } from "@/components/AppIcon";

export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }, { size: "512-maskable" }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const px = size.startsWith("192") ? 192 : 512;
  return new ImageResponse(<AppIcon size={px} padded={size.endsWith("maskable")} />, { width: px, height: px });
}
