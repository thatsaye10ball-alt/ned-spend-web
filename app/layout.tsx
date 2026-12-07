import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NED SPEND | Shop More. Spend Less.",
  description: "Discover everyday finds across electronics, home, fashion, beauty, pets and more.",
  icons: { icon: "/favicon.png", apple: "/ned-spend-logo.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
