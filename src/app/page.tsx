import Link from "next/link";
import { LockKeyhole, Wallet } from "lucide-react";
import {
  AcceptedItemsSection,
  BottomCtaBanner,
  FaqSection,
  HowItWorksSection,
  LandingHero,
} from "@/components/public/landing-sections";
import { LoanCalculator } from "@/components/public/loan-calculator";
import { ThriftStoreGrid } from "@/components/public/thrift-store-grid";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getPublicForSaleItems } from "@/db/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { items, dbConfigured } = await getPublicForSaleItems();

  const brandName =
    process.env.NEXT_PUBLIC_BRAND_NAME || "Campus Vault & Thrift";
  const adminWhatsapp =
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || "94771234567";

  return (
    <div className="min-h-screen bg-slate-50/70">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Wallet className="size-4" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">
                {brandName}
              </p>
              <p className="text-[11px] text-muted-foreground">
                Student Micro-Pawn &amp; Thrift Exchange
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hidden md:inline-flex"
            >
              <a href="#how-it-works">How It Works</a>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hidden sm:inline-flex"
            >
              <a href="#calculator">Calculator</a>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hidden lg:inline-flex"
            >
              <a href="#accepted-items">Accepted Gear</a>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hidden sm:inline-flex"
            >
              <a href="#store">Thrift Store</a>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="hidden md:inline-flex"
            >
              <a href="#faq">FAQ</a>
            </Button>
            <Button
              size="sm"
              asChild
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <a href="#calculator">Get Quote</a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin">
                <LockKeyhole className="size-3.5" />
                <span className="hidden sm:inline">Admin Portal</span>
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Main Landing Page Content */}
      <main className="mx-auto max-w-6xl space-y-14 px-4 py-8 sm:px-6 sm:py-10">
        <LandingHero itemCount={items.length} />

        <HowItWorksSection />

        <LoanCalculator adminWhatsapp={adminWhatsapp} />

        <AcceptedItemsSection />

        <Separator />

        <ThriftStoreGrid
          items={items}
          adminWhatsapp={adminWhatsapp}
          dbConfigured={dbConfigured}
        />

        <FaqSection />

        <BottomCtaBanner adminWhatsapp={adminWhatsapp} brandName={brandName} />
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t bg-white py-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 text-xs text-muted-foreground sm:grid-cols-3 sm:px-6">
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-900">{brandName}</p>
            <p className="leading-relaxed">
              Campus Micro-Pawn Lending &amp; Verified Student Thrift Exchange.
              Transparent short-term liquidity with zero hidden charges.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Quick Navigation</p>
            <ul className="space-y-1.5">
              <li>
                <a href="#how-it-works" className="hover:text-slate-900">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#calculator" className="hover:text-slate-900">
                  Dual-Plan Loan Calculator
                </a>
              </li>
              <li>
                <a href="#accepted-items" className="hover:text-slate-900">
                  Accepted Collateral
                </a>
              </li>
              <li>
                <a href="#store" className="hover:text-slate-900">
                  Campus Thrift Store
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-slate-900">
                  FAQ &amp; Policies
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-slate-900">Privacy &amp; Terms</p>
            <p className="leading-relaxed">
              Public storefront displays verified resale stock only; borrower
              identities, Student IDs, and loan records remain strictly private.
            </p>
            <p className="pt-1">
              <Link
                href="/admin"
                className="font-medium text-slate-700 underline-offset-4 hover:underline"
              >
                Operator Sign In &rarr;
              </Link>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
