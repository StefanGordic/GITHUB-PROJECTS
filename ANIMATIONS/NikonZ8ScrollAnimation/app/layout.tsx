import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import "./globals.css";

// Jedan promenljivi font za naslove (preuzima se pri build-u i servira lokalno);
// ostatak teksta koristi sistemske fontove.
const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display-face",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nikon Z 8 — Exploded view · Studio 9",
  description: "Scroll animacija koja rastavlja Nikon Z 8 na stvarne delove.",
};

export const viewport: Viewport = {
  themeColor: "#08090b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sr-Latn" className={display.variable}>
      <body>{children}</body>
    </html>
  );
}
