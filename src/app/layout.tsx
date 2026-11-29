import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { getPublicSiteConfig } from "@/lib/config";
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

export async function generateMetadata(): Promise<Metadata> {
  const config = getPublicSiteConfig();
  return {
    title: `${config.brandName} | ${config.universityName} Micro-Pawn & Thrift`,
    description: `Exclusive short-term collateral cash loans and verified student thrift store for ${config.universityName} students.`,
  };
}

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
