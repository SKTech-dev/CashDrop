import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Cpu,
  FileCheck2,
  Gamepad2,
  Headphones,
  HelpCircle,
  Laptop,
  Lock,
  MapPin,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Watch,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatPhoneDisplay, type PublicSiteConfig } from "@/lib/config";
import {
  buildWhatsAppUrl,
  calculatePlanA,
  calculatePlanB,
  formatLkr,
} from "@/lib/pricing";

interface SectionProps {
  config: PublicSiteConfig;
}

interface LandingHeroProps extends SectionProps {
  itemCount: number;
}

export function LandingHero({ itemCount, config }: LandingHeroProps) {
  const sampleValue = config.sampleAssetValueLkr;
  const sampleDays = Math.min(
    config.maxLoanDays,
    Math.max(config.minLoanDays, config.sampleDays)
  );
  const samplePlanA = calculatePlanA(sampleValue, sampleDays);
  const samplePlanB = calculatePlanB(sampleValue, sampleDays);
  const maxPlanBLtvPct =
    Math.round(
      Math.max(
        config.planBMinLtv,
        config.planBBaseLtv - config.planBLtvDecay * config.minLoanDays
      ) * 1000
    ) / 10;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white px-5 py-8 shadow-sm sm:px-8 sm:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-emerald-100/60 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 size-72 rounded-full bg-indigo-100/60 blur-3xl"
      />

      <div className="relative grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-600">
              <ShieldCheck className="size-3.5" />
              Exclusively for {config.universityName} Students
            </Badge>
            <Badge variant="outline" className="font-mono text-xs">
              {config.minLoanDays}–{config.maxLoanDays} Days ·{" "}
              {formatLkr(config.minFeeLkr)} Min Fee
            </Badge>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
              Instant cash backed by your gear — exclusively for{" "}
              {config.universityName} students.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Built strictly for verified {config.universityName} undergraduates
              and postgraduates. Use your calculator, headphones, laptop, or
              textbooks as safe short-term collateral, get a signed PDF buy-back
              receipt on WhatsApp, and reclaim your item within{" "}
              {config.maxLoanDays} days.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              asChild
              size="lg"
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <a href="#calculator">
                Calculate Your Offer
                <ArrowRight className="size-4" />
              </a>
            </Button>

            <Button asChild size="lg" variant="outline">
              <a href="#store" className="gap-2">
                <ShoppingBag className="size-4 text-indigo-600" />
                Browse Thrift Store
                <Badge variant="secondary" className="font-mono text-xs">
                  {itemCount}
                </Badge>
              </a>
            </Button>
          </div>

          <div className="grid gap-2.5 pt-1 text-xs text-slate-600 sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="size-4 shrink-0 text-emerald-600" />
              <span>Signed PDF Collateral Ticket</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-indigo-600" />
              <span>
                Flexible {config.minLoanDays}–{config.maxLoanDays} Day Terms
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="size-4 shrink-0 text-slate-700" />
              <span>Private Student Records</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <Card className="border-slate-800 bg-slate-900 text-white shadow-xl">
            <CardHeader className="border-b border-slate-800 pb-4">
              <div className="flex items-center justify-between gap-2">
                <Badge className="bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20">
                  Sample {sampleDays}-Day Quote
                </Badge>
                <span className="font-mono text-xs text-slate-400">
                  Asset Value: {formatLkr(sampleValue)}
                </span>
              </div>
              <CardTitle className="pt-1 text-base font-semibold text-white">
                Two Transparent Ways to Borrow
              </CardTitle>
              <CardDescription className="text-xs text-slate-400">
                Compare maximum upfront cash against lower flat daily fees.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3 pt-4">
              <div className="rounded-lg border border-slate-800 bg-slate-800/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-400">
                    Plan A — Max Cash Today
                  </span>
                  <Badge
                    variant="outline"
                    className="border-slate-700 font-mono text-[11px] text-slate-300"
                  >
                    {Math.round(config.planALtv * 100)}% LTV
                  </Badge>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-mono text-xl font-bold text-white">
                    {formatLkr(samplePlanA.principal)}
                  </span>
                  <span className="font-mono text-xs text-slate-300">
                    Repay {formatLkr(samplePlanA.repaymentDue)}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-slate-800 bg-slate-800/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-300">
                    Plan B — Easy Flat Payback
                  </span>
                  <Badge
                    variant="outline"
                    className="border-slate-700 font-mono text-[11px] text-slate-300"
                  >
                    {(config.planBDailyRate * 100).toFixed(1)}%/day flat
                  </Badge>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-mono text-xl font-bold text-white">
                    {formatLkr(samplePlanB.principal)}
                  </span>
                  <span className="font-mono text-xs text-slate-300">
                    Repay {formatLkr(samplePlanB.repaymentDue)}
                  </span>
                </div>
              </div>

              <Separator className="bg-slate-800" />

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="rounded-md bg-slate-800/50 p-2">
                  <p className="font-mono text-sm font-bold text-emerald-400">
                    {maxPlanBLtvPct}%
                  </p>
                  <p className="text-[10px] text-slate-400">Max LTV</p>
                </div>
                <div className="rounded-md bg-slate-800/50 p-2">
                  <p className="font-mono text-sm font-bold text-white">
                    {formatLkr(config.minFeeLkr)}
                  </p>
                  <p className="text-[10px] text-slate-400">Min Fee</p>
                </div>
                <div className="rounded-md bg-slate-800/50 p-2">
                  <p className="font-mono text-sm font-bold text-indigo-300">
                    Same Day
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {config.universityShortName} Handoff
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection({ config }: SectionProps) {
  const steps = [
    {
      step: "01",
      title: "Estimate & Pick a Plan",
      description: `Enter your item's second-hand value and choose ${config.minLoanDays}–${config.maxLoanDays} days. Compare Plan A (Max Cash) vs. Plan B (Flat ${(config.planBDailyRate * 100).toFixed(1)}%/day) and send your request via WhatsApp.`,
      icon: Calculator,
      accent: "text-emerald-600 bg-emerald-50",
    },
    {
      step: "02",
      title: `${config.universityShortName} Handoff & PDF Ticket`,
      description: `Meet at ${config.handoffLocation} for a quick condition check with your ${config.universityName} Student ID. Receive cash on the spot plus an official PDF collateral receipt.`,
      icon: FileCheck2,
      accent: "text-indigo-600 bg-indigo-50",
    },
    {
      step: "03",
      title: "Repay or Extend Anytime",
      description: `Pay the agreed amount before your due date to reclaim your item, or request an extension addendum. Unclaimed items move to the ${config.universityShortName} Thrift Store.`,
      icon: CheckCircle2,
      accent: "text-slate-700 bg-slate-100",
    },
  ];

  return (
    <section id="how-it-works" className="scroll-mt-24 space-y-6">
      <div className="space-y-1.5">
        <Badge variant="outline" className="gap-1.5 font-medium">
          <Sparkles className="size-3.5 text-emerald-600" />
          Simple 3-Step Process
        </Badge>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          How {config.brandName} Works
        </h2>
        <p className="max-w-2xl text-sm text-slate-600">
          Tailored exclusively for {config.universityName} students — zero
          paperwork delays, clear PDF buy-back guarantees, and respectful
          handling of your gear.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.step}
              className="border-slate-200/90 bg-white transition-shadow hover:shadow-sm"
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex size-10 items-center justify-center rounded-lg ${item.accent}`}
                  >
                    <Icon className="size-5" />
                  </div>
                  <Badge variant="secondary" className="font-mono text-xs">
                    Step {item.step}
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-base font-bold text-slate-900">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

const ACCEPTED_CATEGORIES = [
  {
    title: "Scientific Calculators",
    examples: "Casio fx-991EX / CW, graphing calculators",
    icon: Calculator,
  },
  {
    title: "Audio & Headphones",
    examples: "Sony, JBL, Anker Soundcore, studio headsets",
    icon: Headphones,
  },
  {
    title: "Laptops & Tablets",
    examples: "Ultrabooks, iPads, student tablets with charger",
    icon: Laptop,
  },
  {
    title: "Peripherals & Gaming",
    examples: "Mechanical keyboards, mice, controllers, SSDs",
    icon: Gamepad2,
  },
  {
    title: "Wearables & Power",
    examples: "Smartwatches, high-capacity PD power banks",
    icon: Watch,
  },
  {
    title: "Engineering & Books",
    examples: "Arduino/sensor kits, drafting tools, core textbooks",
    icon: BookOpen,
  },
];

export function AcceptedItemsSection({ config }: SectionProps) {
  return (
    <section id="accepted-items" className="scroll-mt-24 space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <Badge variant="outline" className="gap-1.5 font-medium">
            <Cpu className="size-3.5 text-indigo-600" />
            Eligible Collateral
          </Badge>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Accepted {config.universityShortName} Student Gear
          </h2>
          <p className="max-w-2xl text-sm text-slate-600">
            Items must be in clean working condition, owned by you, and paired
            with a valid {config.universityName} Student ID at handoff.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit text-xs">
          Minimum Asset Value: {formatLkr(config.minAssetValueLkr)}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACCEPTED_CATEGORIES.map((category) => {
          const Icon = category.icon;
          return (
            <Card
              key={category.title}
              className="border-slate-200/90 bg-white"
            >
              <CardHeader className="flex flex-row items-start gap-3 space-y-0 pb-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                  <Icon className="size-4" />
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-sm font-bold text-slate-900">
                    {category.title}
                  </CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {category.examples}
                  </CardDescription>
                </div>
              </CardHeader>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export function FaqSection({ config }: SectionProps) {
  const formattedWhatsapp = formatPhoneDisplay(config.adminWhatsapp);
  const faqs = [
    {
      question: "Who is eligible to borrow?",
      answer: `This service operates exclusively for ${config.universityName} students. You will present your valid ${config.universityShortName} Student ID during item handoff at ${config.handoffLocation}.`,
    },
    {
      question: "Can I pay back my loan early?",
      answer:
        "Yes — you can reclaim your collateral on any day prior to your due date. Per the signed PDF receipt, early repayment settles the full agreed repayment amount (R) with no partial-day fee rebates.",
    },
    {
      question: "What if I need a few extra days before paying back?",
      answer: `Message us on WhatsApp (${formattedWhatsapp}) before your due date to request an extension. We recalculate the updated fee under your chosen plan and issue an Updated PDF Addendum.`,
    },
    {
      question: "Is my Student ID or loan history shown on the Thrift Store?",
      answer: `Never. After an unclaimed due date, only the item photo, condition notes, and resale price appear on the ${config.universityShortName} Thrift Store. Borrower names, Student IDs, and WhatsApp numbers stay private.`,
    },
  ];

  return (
    <section id="faq" className="scroll-mt-24 space-y-6">
      <div className="space-y-1.5">
        <Badge variant="outline" className="gap-1.5 font-medium">
          <HelpCircle className="size-3.5 text-slate-700" />
          Clear Terms &amp; Policies
        </Badge>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {faqs.map((faq) => (
          <Card key={faq.question} className="border-slate-200/90 bg-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-slate-900">
                {faq.question}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs leading-relaxed text-slate-600">
                {faq.answer}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function BottomCtaBanner({ config }: SectionProps) {
  const formattedWhatsapp = formatPhoneDisplay(config.adminWhatsapp);
  const generalChatUrl = config.adminWhatsapp
    ? buildWhatsAppUrl(
        config.adminWhatsapp,
        `Hi ${config.brandName}! I'm a ${config.universityName} student with a question about pawning an item or buying from the ${config.universityShortName} Thrift Store.`
      )
    : "#calculator";

  return (
    <Card className="border-slate-800 bg-slate-900 text-white">
      <CardContent className="flex flex-col items-start justify-between gap-6 py-8 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <Badge className="bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/20">
            Exclusively for {config.universityName}
          </Badge>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Need quick cash or eyeing a {config.universityShortName} thrift
            drop?
          </h2>
          <p className="max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
            Run your numbers in the calculator above or message us directly on
            WhatsApp to arrange a quick meetup.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-mono">
              <MessageCircle className="size-3.5 text-emerald-400" />
              {formattedWhatsapp}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-indigo-300" />
              {config.handoffLocation}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-3.5 text-slate-400" />
              {config.supportHours}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button
            asChild
            size="lg"
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <a href="#calculator">Start Loan Estimate</a>
          </Button>
          {config.adminWhatsapp && (
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 hover:text-white"
            >
              <a
                href={generalChatUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-4" />
                Chat on WhatsApp
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
