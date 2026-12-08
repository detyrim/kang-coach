import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";
import TabBar from "@/components/TabBar";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const spaceMono = Space_Mono({ variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "KANG — AI coach (sample data)",
  description: "An AI coach that answers from Garmin measurements and a handwritten journal. Demo with fictional data.",
};

export const viewport: Viewport = {
  themeColor: "#2E3320",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={`${spaceGrotesk.variable} ${spaceMono.variable}`}>
      <body>
        <header className="top">
          <span className="wordmark">KANG<i /></span>
          <span className="sample-pill">예시 데이터</span>
        </header>
        <div className="scroll">{children}</div>
        <TabBar />
      </body>
    </html>
  );
}
