import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://malinska-stay.hr"),
  title: {
    default: "Malinska Stay",
    template: "%s | Malinska Stay",
  },
  manifest: "/manifest.json",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "EMgX1z0L6kDDvSXlArJgdpqwgYZwnTZ3wypI2amIh2Q",
  },
};

// <html>/<body> renderiraju root layouti segmenata (app/[locale], admin,
// placanje, jedinice) i app/not-found.tsx, preko components/HtmlShell.tsx.
// Ovdje se NE čitaju headers()/getLocale() — inače su SVE rute dinamičke.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
