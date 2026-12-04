import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import "./light.css";

const hanken = Hanken_Grotesk({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-hanken", display: "swap" });

export const metadata: Metadata = {
  title: "PackGuard: stop fake Python packages at install time",
  description:
    "PackGuard is an install-time gateway between pip and PyPI. It blocks AI-hallucinated and slopsquatted packages before they reach your machine. A Final Year Project at FAST-NUCES Karachi.",
  icons: { icon: "/favicon-light.svg" },
  openGraph: {
    title: "PackGuard",
    description: "An install-time gateway between pip and PyPI that blocks AI-hallucinated and slopsquatted packages.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#f7f9fa" };

export default function LightLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={hanken.variable} suppressHydrationWarning>
      <head>
        {/* Marks that script runs, so reveal animations only hide content when they can show it again. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
