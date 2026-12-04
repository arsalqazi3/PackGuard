import type { Metadata, Viewport } from "next";
import { Chakra_Petch, IBM_Plex_Sans } from "next/font/google";
import "./dark.css";

const chakra = Chakra_Petch({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-chakra", display: "swap" });
const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

export const metadata: Metadata = {
  title: "PackGuard: AI-made packages stop at the gate",
  description:
    "PackGuard is an install-time security gateway between pip and PyPI. It blocks AI-hallucinated and slopsquatted packages before they reach your machine. A Final Year Project at FAST-NUCES Karachi.",
  icons: { icon: "/favicon-dark.svg" },
  openGraph: {
    title: "PackGuard",
    description: "An install-time security gateway that blocks AI-hallucinated and slopsquatted Python packages.",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#0a0e0d", viewportFit: "cover" };

export default function DarkLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${chakra.variable} ${plex.variable}`} suppressHydrationWarning>
      <head>
        {/* Marks that script runs, so reveal animations only hide content when they can show it again. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
