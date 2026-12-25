import type { Metadata, Viewport } from "next";
import { Space_Grotesk, Space_Mono } from "next/font/google";
import LangSwitch from "@/components/LangSwitch";
import PageTransition from "@/components/PageTransition";
import TabBar from "@/components/TabBar";
import { currentLang } from "@/lib/server/lang";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const spaceMono = Space_Mono({ variable: "--font-space-mono", subsets: ["latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "KANG — AI coach (sample data)",
  description: "An AI coach that answers from Garmin measurements and a journal. Demo with fictional data.",
};

export const viewport: Viewport = {
  themeColor: "#2E3320",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const lang = await currentLang();
  return (
    <html lang={lang} className={`${spaceGrotesk.variable} ${spaceMono.variable}`}>
      <body>
        <header className="top">
          <span className="wordmark">KANG<i /></span>
          <span className="top-right">
            <LangSwitch lang={lang} />
            <span className="sample-pill">{lang === "ko" ? "예시 데이터" : "Sample data"}</span>
          </span>
        </header>
        <div className="pages"><PageTransition>{children}</PageTransition></div>
        <TabBar label={lang === "ko" ? "메뉴" : "Main"} />
      </body>
    </html>
  );
}
