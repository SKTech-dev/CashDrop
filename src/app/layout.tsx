import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const brandName =
  process.env.NEXT_PUBLIC_BRAND_NAME || "Campus Vault & Thrift";

export const metadata: Metadata = {
  title: `${brandName} | Micro-Pawn & Campus Thrift Store`,
  description:
    "Instant short-term collateral cash loans for university students and verified second-hand campus tech & gear.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-slate-50/70 font-sans text-slate-900 antialiased">
        {children}
        <Toaster richColors position="top-right" theme="light" />
      </body>
    </html>
  );
}
