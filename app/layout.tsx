import type { Metadata, Viewport } from "next";
import "./globals.css";
import { DM_Sans, Manrope } from "next/font/google";
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400","500","600","700","800"], variable: "--font-dm-sans", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["500","600","700","800"], variable: "--font-manrope", display: "swap" });
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "../lib/site";
import { MobileTabBar } from "../components/mobile-tab-bar";

// Fonts load via Google Fonts stylesheet below (next/font/google
// fails to fetch on this VM). Revisit self-hosting later.
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1769C2" };
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} | ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    images: [{ url: "/ned-spend-logo.png", alt: `${SITE_NAME} — ${SITE_TAGLINE}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    images: ["/ned-spend-logo.png"],
  },
  icons: { icon: "/favicon.png", apple: "/ned-spend-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${manrope.variable}`}>
      <body>
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:font-bold focus:text-white">Skip to content</a>
        <div id="main-content" className="pb-[84px] md:pb-0">{children}</div>
        <MobileTabBar />
      </body>
    </html>
  );
}
