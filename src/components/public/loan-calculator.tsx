"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { formatPhoneDisplay, type PublicSiteConfig } from "@/lib/config";
import {
  buildWhatsAppUrl,
  calculatePlanA,
  calculatePlanB,
  formatLkr,
  type LoanPlanType,
} from "@/lib/pricing";

export interface CalculatorPresetSelection {
  name: string;
  value: number;
  nonce: number;
}

interface LoanCalculatorProps {
  config: PublicSiteConfig;
  selectedPreset?: CalculatorPresetSelection | null;
  onClearPreset?: () => void;
}

export function LoanCalculator({
  config,
  selectedPreset,
  onClearPreset,
}: LoanCalculatorProps) {
  const defaultPreset = String(
    config.valuePresets[1] ?? config.valuePresets[0] ?? 8000
  );
  const [rawValue, setRawValue] = useState<string>(defaultPreset);
  const [days, setDays] = useState<number>(
    Math.min(config.maxLoanDays, Math.max(config.minLoanDays, config.sampleDays))
  );
  const [selectedPlan, setSelectedPlan] = useState<LoanPlanType>("PLAN_A");

  useEffect(() => {
    if (selectedPreset) {
      setRawValue(String(selectedPreset.value));
    }
  }, [selectedPreset]);

  const parsedValue = Number.parseInt(rawValue, 10);
  const isValidValue =
    Number.isFinite(parsedValue) && parsedValue >= config.minAssetValueLkr;
  const effectiveValue = isValidValue ? parsedValue : config.minAssetValueLkr;

  const planA = useMemo(
    () => calculatePlanA(effectiveValue, days),
    [effectiveValue, days]
  );
  const planB = useMemo(
    () => calculatePlanB(effectiveValue, days),
    [effectiveValue, days]
  );

  const activeOffer = selectedPlan === "PLAN_A" ? planA : planB;
  const activePlanTitle =
    selectedPlan === "PLAN_A"
      ? "Plan A — Max Cash Today"
      : "Plan B — Easy Flat Payback";

  const formattedWhatsapp = formatPhoneDisplay(config.adminWhatsapp);

  const whatsAppHref = useMemo(() => {
    const itemLine = selectedPreset
      ? `Item: ${selectedPreset.name} (Standard guide value ${formatLkr(selectedPreset.value)})`
      : `Item details: [Write item name & condition here]`;
    const message = [
      `Hi ${config.brandName}! I'm a ${config.universityName} student requesting a collateral loan quote:`,
      `• Selected Plan: ${activePlanTitle}`,
      `• Estimated Asset Value: ${formatLkr(effectiveValue)}`,
      `• Duration: ${days} day(s)`,
      `• Cash Today (Principal): ${formatLkr(activeOffer.principal)}`,
      `• Agreed Repayment: ${formatLkr(activeOffer.repaymentDue)}`,
      ``,
      itemLine,
    ].join("\n");
    return buildWhatsAppUrl(config.adminWhatsapp, message);
  }, [
    activeOffer,
    activePlanTitle,
    config.adminWhatsapp,
    config.brandName,
    config.universityName,
    days,
    effectiveValue,
    selectedPreset,
  ]);

  return (
    <section id="calculator" className="scroll-mt-24 space-y-6">
      <Card className="border-slate-200/90 bg-white shadow-sm">
        <CardHeader className="space-y-2 border-b bg-slate-50/60 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
              Instant Dual-Plan Estimator
            </Badge>
            <span className="text-xs font-medium text-muted-foreground">
              Exclusively for {config.universityShortName} · Same-day handoff
            </span>
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
            Calculate Your Collateral Loan Offer
          </CardTitle>
          <CardDescription className="text-sm text-slate-600">
            Enter your gadget, textbook, calculator, or gear&apos;s second-hand
            resale value and pick a payback window from {config.minLoanDays} to{" "}
            {config.maxLoanDays} days.
          </CardDescription>
          {selectedPreset && (
            <div className="pt-1">
              <Badge
                variant="secondary"
                className="gap-1.5 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
              >
                Selected from Price Guide: {selectedPreset.name}
                {onClearPreset && (
                  <button
                    type="button"
                    aria-label="Clear selected item"
                    onClick={onClearPreset}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-emerald-200/70"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </Badge>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-6 md:grid-cols-2">
            {/* Estimated Value V */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="asset-value-input"
                  className="text-sm font-semibold text-slate-800"
                >
                  Estimated Second-Hand Value (LKR)
                </Label>
                <Badge variant="outline" className="font-mono text-xs">
                  Min {formatLkr(config.minAssetValueLkr)}
                </Badge>
              </div>
              <Input
                id="asset-value-input"
                type="number"
                min={config.minAssetValueLkr}
                step={100}
                value={rawValue}
                onChange={(e) => setRawValue(e.target.value)}
                className="h-11 font-mono text-base font-semibold"
                placeholder="e.g. 8000"
              />
              {!isValidValue && (
                <p className="text-xs font-medium text-destructive">
                  Enter at least {formatLkr(config.minAssetValueLkr)} to
                  calculate an offer (previewing minimum{" "}
                  {formatLkr(config.minAssetValueLkr)}).
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {config.valuePresets.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    size="xs"
                    variant={effectiveValue === preset ? "default" : "outline"}
                    onClick={() => setRawValue(String(preset))}
                  >
                    {formatLkr(preset)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Duration D Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="loan-days-slider"
                  className="text-sm font-semibold text-slate-800"
                >
                  Loan Duration
                </Label>
                <Badge
                  variant="secondary"
                  className="gap-1 font-mono text-xs font-semibold"
                >
                  <Clock className="size-3" />
                  {days} {days === 1 ? "Day" : "Days"}
                </Badge>
              </div>
              <div className="pt-3 pb-1">
                <Slider
                  id="loan-days-slider"
                  min={config.minLoanDays}
                  max={config.maxLoanDays}
                  step={1}
                  value={[days]}
                  onValueChange={(vals) => {
                    if (typeof vals[0] === "number") {
                      setDays(vals[0]);
                    }
                  }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{config.minLoanDays} day</span>
                <span>7 days (Tier 1)</span>
                <span>14 days (Tier 2)</span>
                <span>{config.maxLoanDays} days</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Side-by-side Plan A vs Plan B Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Plan A */}
            <Card
              role="button"
              tabIndex={0}
              aria-pressed={selectedPlan === "PLAN_A"}
              onClick={() => setSelectedPlan("PLAN_A")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedPlan("PLAN_A");
                }
              }}
              className={`cursor-pointer transition-all ${
                selectedPlan === "PLAN_A"
                  ? "ring-2 ring-emerald-600 bg-emerald-50/40 shadow-md"
                  : "hover:ring-2 hover:ring-slate-300"
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={selectedPlan === "PLAN_A" ? "default" : "secondary"}
                    className={
                      selectedPlan === "PLAN_A"
                        ? "bg-emerald-600 text-white"
                        : ""
                    }
                  >
                    <TrendingUp className="size-3" />
                    Plan A
                  </Badge>
                  <Badge variant="outline" className="font-mono text-xs">
                    {Math.round(config.planALtv * 100)}% LTV ·{" "}
                    {(planA.dailyRate * 100).toFixed(1)}%/day
                  </Badge>
                </div>
                <CardTitle className="flex items-center justify-between pt-1 text-lg font-bold">
                  <span>Max Cash Today</span>
                  {selectedPlan === "PLAN_A" && (
                    <CheckCircle2 className="size-5 text-emerald-600" />
                  )}
                </CardTitle>
                <CardDescription>
                  Fixed {Math.round(config.planALtv * 100)}% payout upfront with
                  tiered daily service rates.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 pt-2">
                <div className="rounded-lg border bg-white p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Cash You Receive Today (P)
                  </p>
                  <p className="font-mono text-2xl font-bold text-slate-900">
                    {formatLkr(planA.principal)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md bg-slate-100/80 p-2.5">
                    <span className="text-muted-foreground">
                      Service Fee (F)
                    </span>
                    <p className="font-mono text-sm font-semibold text-slate-800">
                      {formatLkr(planA.fee)}
                    </p>
                  </div>
                  <div className="rounded-md bg-slate-100/80 p-2.5">
                    <span className="text-muted-foreground">
                      Repay in {days}d (R)
                    </span>
                    <p className="font-mono text-sm font-semibold text-emerald-700">
                      {formatLkr(planA.repaymentDue)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Plan B */}
            <Card
              role="button"
              tabIndex={0}
              aria-pressed={selectedPlan === "PLAN_B"}
              onClick={() => setSelectedPlan("PLAN_B")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedPlan("PLAN_B");
                }
              }}
              className={`cursor-pointer transition-all ${
                selectedPlan === "PLAN_B"
                  ? "ring-2 ring-indigo-600 bg-indigo-50/40 shadow-md"
                  : "hover:ring-2 hover:ring-slate-300"
              }`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    variant={selectedPlan === "PLAN_B" ? "default" : "secondary"}
                    className={
                      selectedPlan === "PLAN_B"
                        ? "bg-indigo-600 text-white"
                        : ""
                    }
                  >
                    <Sparkles className="size-3" />
                    Plan B
                  </Badge>
                  <Badge variant="outline" className="font-mono text-xs">
                    {Math.round(planB.ltvRatio * 1000) / 10}% LTV ·{" "}
                    {(config.planBDailyRate * 100).toFixed(1)}%/day
                  </Badge>
                </div>
                <CardTitle className="flex items-center justify-between pt-1 text-lg font-bold">
                  <span>Easy Flat Payback</span>
                  {selectedPlan === "PLAN_B" && (
                    <CheckCircle2 className="size-5 text-indigo-600" />
                  )}
                </CardTitle>
                <CardDescription>
                  Time-adjusted LTV at a flat{" "}
                  {(config.planBDailyRate * 100).toFixed(1)}% daily fee.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-3 pt-2">
                <div className="rounded-lg border bg-white p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Cash You Receive Today (P)
                  </p>
                  <p className="font-mono text-2xl font-bold text-slate-900">
                    {formatLkr(planB.principal)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-md bg-slate-100/80 p-2.5">
                    <span className="text-muted-foreground">
                      Service Fee (F)
                    </span>
                    <p className="font-mono text-sm font-semibold text-slate-800">
                      {formatLkr(planB.fee)}
                    </p>
                  </div>
                  <div className="rounded-md bg-slate-100/80 p-2.5">
                    <span className="text-muted-foreground">
                      Repay in {days}d (R)
                    </span>
                    <p className="font-mono text-sm font-semibold text-indigo-700">
                      {formatLkr(planB.repaymentDue)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch justify-between gap-4 border-t bg-slate-50/70 py-4 sm:flex-row sm:items-center">
          <div className="space-y-0.5 text-sm">
            <p className="font-semibold text-slate-900">
              Selected: {activePlanTitle}
            </p>
            <p className="text-xs text-muted-foreground">
              Get{" "}
              <span className="font-mono font-semibold text-slate-800">
                {formatLkr(activeOffer.principal)}
              </span>{" "}
              today · Repay{" "}
              <span className="font-mono font-semibold text-slate-800">
                {formatLkr(activeOffer.repaymentDue)}
              </span>{" "}
              within {days} day(s) · Min fee {formatLkr(config.minFeeLkr)} ·
              WhatsApp:{" "}
              <span className="font-mono font-medium text-slate-800">
                {formattedWhatsapp}
              </span>
            </p>
          </div>

          {config.adminWhatsapp ? (
            <Button
              asChild
              size="lg"
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-4" />
                Request via WhatsApp
              </a>
            </Button>
          ) : (
            <Button size="lg" disabled>
              <MessageCircle className="size-4" />
              WhatsApp Not Configured
            </Button>
          )}
        </CardFooter>
      </Card>
    </section>
  );
}
