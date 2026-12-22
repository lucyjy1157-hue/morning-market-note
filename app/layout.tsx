import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import { SWRegister } from "@/components/SWRegister";
import "./globals.css";

const sans = Noto_Sans_KR({ weight: ["400", "500", "700"], subsets: ["latin"], variable: "--font-noto-sans", display: "swap", preload: false });
const serif = Noto_Serif_KR({ weight: ["600", "700", "900"], subsets: ["latin"], variable: "--font-noto-serif", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "아침 시장 노트",
  description: "한국·미국 주식을 함께 하는 초보 투자자를 위한 매일 아침 시장 브리핑",
  applicationName: "아침 시장 노트",
  appleWebApp: { capable: true, title: "시장 노트", statusBarStyle: "default" },
  robots: { index: false, follow: false },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#F5EFE3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${sans.variable} ${serif.variable}`}>
      <body>
        {/* 휴대폰(390px) 기준 한 단. PC 에서는 가운데 종이 한 장처럼 보인다. */}
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-paper md:my-6 md:min-h-[calc(100dvh-48px)] md:rounded-[18px] md:shadow-[0_1px_0_#D9CFBD,0_12px_40px_rgba(34,32,28,0.08)] md:overflow-clip">
          {children}
        </div>
        <SWRegister />
      </body>
    </html>
  );
}
