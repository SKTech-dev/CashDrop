import Link from "next/link";
import { LockKeyhole, Mail, MapPin, MessageCircle, Clock } from "lucide-react";
import { CashDropLogo } from "@/components/brand/cashdrop-logo";
import {
  BottomCtaBanner,
  FaqSection,
  HowItWorksSection,
  LandingHero,
} from "@/components/public/landing-sections";
import { CalculatorAndCatalog } from "@/components/public/calculator-and-catalog";
import { ThriftStoreGrid } from "@/components/public/thrift-store-grid";
import { WhatsAppFloatingWidget } from "@/components/public/whatsapp-floating-widget";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { getPublicAcceptedItems, getPublicForSaleItems } from "@/db/queries";
import { formatPhoneDisplay, getPublicSiteConfig } from "@/lib/config";
import { buildWhatsAppUrl } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ items, dbConfigured }, acceptedItems, config] = await Promise.all([
    getPublicForSaleItems(),
    getPublicAcceptedItems(),
    Promise.resolve(getPublicSiteConfig()),
  ]);

  const formattedWhatsapp = formatPhoneDisplay(config.adminWhatsapp);
  const directWhatsappUrl = config.adminWhatsapp
    ? buildWhatsAppUrl(
        config.adminWhatsapp,
        `Hi ${config.brandName}! I'm a ${config.universityName} student and have a quick question.`
      )
    : "#calculator";

  return (
    <div className="min-h-screen bg-slate-50/70">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <CashDropLogo className="size-9 shrink-0" />
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">
                {config.brandName}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {config.universityShortName} Micro-Pawn &amp; Thrift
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
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Main Landing Page Content */}
      <main className="mx-auto max-w-6xl space-y-14 px-4 py-8 sm:px-6 sm:py-10">
        <LandingHero itemCount={items.length} config={config} />

        <HowItWorksSection config={config} />

        <CalculatorAndCatalog config={config} acceptedItems={acceptedItems} />

        <Separator />

        <ThriftStoreGrid
          items={items}
          config={config}
          dbConfigured={dbConfigured}
        />

        <FaqSection config={config} />

        <BottomCtaBanner config={config} />
      </main>

      {/* Footer with Visible Contact Info */}
      <footer className="mt-16 border-t bg-white py-10">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 text-xs text-muted-foreground sm:grid-cols-3 sm:px-6">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <CashDropLogo className="size-7" />
              <p className="text-sm font-bold text-slate-900">
                {config.brandName}
              </p>
            </div>
            <p className="leading-relaxed">
              Exclusively for {config.universityName} students. Short-term
              collateral cash loans and verified second-hand student gear with
              zero hidden charges.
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
                  {config.universityShortName} Thrift Store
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
            <p className="font-semibold text-slate-900">
              Contact &amp; Handoff Info
            </p>
            <ul className="space-y-1.5">
              <li className="flex items-center gap-1.5">
                <MessageCircle className="size-3.5 shrink-0 text-emerald-600" />
                {config.adminWhatsapp ? (
                  <a
                    href={directWhatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono font-medium text-slate-800 hover:underline"
                  >
                    WhatsApp: {formattedWhatsapp}
                  </a>
                ) : (
                  <span>WhatsApp: Set NEXT_PUBLIC_ADMIN_WHATSAPP</span>
                )}
              </li>
              {config.contactEmail && (
                <li className="flex items-center gap-1.5">
                  <Mail className="size-3.5 shrink-0 text-slate-500" />
                  <a
                    href={`mailto:${config.contactEmail}`}
                    className="hover:underline"
                  >
                    {config.contactEmail}
                  </a>
                </li>
              )}
              <li className="flex items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0 text-indigo-600" />
                <span>{config.handoffLocation}</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Clock className="size-3.5 shrink-0 text-slate-500" />
                <span>{config.supportHours}</span>
              </li>
            </ul>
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

      <WhatsAppFloatingWidget config={config} />
    </div>
  );
}
