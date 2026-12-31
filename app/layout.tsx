import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import "./globals.css";

// Designed to keep look-alike letters apart, which matters when reading drug names.
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin"], adjustFontFallback: false });

export const metadata: Metadata = {
  title: "Farhad Medicos",
  description: "Stock, sales and expiry tracking for Farhad Medicos",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${atkinson.className} antialiased`}>{children}</body>
    </html>
  );
}
