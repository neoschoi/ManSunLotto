import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "malcha lotto — AI 로또 통계 분석 & 번호 추천",
  description: "7대 수리통계와 AI 분석 기반 로또 6/45 번호 추천 및 1·2등 당첨 판매점 검색 앱",
  manifest: "/manifest.json",
  icons: {
    icon: "/malcha-logo.webp",
    apple: "/malcha-logo.webp",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#1e293b",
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
