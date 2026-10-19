import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ManSunLotto (만선로또) — 814만 수리통계 예측 엔진",
  description: "만선의 기쁨과 풍요로운 행운! 814만 조합 몬테카를로 시뮬레이션 및 다변량 수리통계 기반 만선로또 분석 유틸리티",
  manifest: "/manifest.json",
  icons: {
    icon: "/mansun-icon.png",
    apple: "/mansun-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#ff8a00",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="bg-white text-[#0f101a] min-h-screen antialiased selection:bg-[#ff8a00] selection:text-white font-rounded">
        {children}
      </body>
    </html>
  );
}
