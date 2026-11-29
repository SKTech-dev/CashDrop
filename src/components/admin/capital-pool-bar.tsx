import {
  Landmark,
  Lock,
  PackageOpen,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatLkr, type CapitalPoolMetrics } from "@/lib/pricing";

interface CapitalPoolBarProps {
  metrics: CapitalPoolMetrics;
}

export function CapitalPoolBar({ metrics }: CapitalPoolBarProps) {
  const utilizationPct =
    metrics.initialPool > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              ((metrics.cashLockedActive + metrics.cashTiedForSale) /
                metrics.initialPool) *
                100
            )
          )
        )
      : 0;

  const isLowPool = metrics.availableCashToLend < 2000;

  return (
    <section aria-label="Capital Pool Guardrails" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Available Cash to Lend */}
      <Card className="border-slate-200/90 bg-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Available to Lend
          </CardTitle>
          <Badge
            variant={isLowPool ? "destructive" : "default"}
            className={!isLowPool ? "bg-emerald-600 text-white" : ""}
          >
            <Wallet className="size-3" />
            {isLowPool ? "Low Liquidity" : "Ready"}
          </Badge>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-2xl font-bold text-slate-900">
            {formatLkr(metrics.availableCashToLend)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Landmark className="size-3" />
            Base Pool: {formatLkr(metrics.initialPool)} ({utilizationPct}% deployed)
          </p>
        </CardContent>
      </Card>

      {/* Cash Locked in Active Loans */}
      <Card className="border-slate-200/90 bg-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Locked in Active Loans
          </CardTitle>
          <Badge variant="secondary" className="font-mono">
            <Lock className="size-3" />
            {metrics.activeCount} Active
          </Badge>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-2xl font-bold text-slate-900">
            {formatLkr(metrics.cashLockedActive)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Principal currently out with student borrowers
          </p>
        </CardContent>
      </Card>

      {/* Cash Tied in Unsold Stock */}
      <Card className="border-slate-200/90 bg-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Tied in Thrift Stock
          </CardTitle>
          <Badge variant="outline" className="font-mono">
            <PackageOpen className="size-3" />
            {metrics.forSaleCount} Listed
          </Badge>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-2xl font-bold text-slate-900">
            {formatLkr(metrics.cashTiedForSale)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Principal awaiting liquidation on public store
          </p>
        </CardContent>
      </Card>

      {/* Realized Net Profit */}
      <Card className="border-slate-200/90 bg-white">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Realized Net Profit
          </CardTitle>
          <Badge
            variant={metrics.realizedNetProfit >= 0 ? "secondary" : "destructive"}
            className="font-mono"
          >
            <TrendingUp className="size-3" />
            {metrics.repaidCount + metrics.soldCount} Settled
          </Badge>
        </CardHeader>
        <CardContent>
          <p
            className={`font-mono text-2xl font-bold ${
              metrics.realizedNetProfit >= 0
                ? "text-emerald-700"
                : "text-destructive"
            }`}
          >
            {metrics.realizedNetProfit >= 0 ? "+" : ""}
            {formatLkr(metrics.realizedNetProfit)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {metrics.repaidCount} repaid · {metrics.soldCount} thrift sales
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
