import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ClipboardList,
  ExternalLink,
  ListChecks,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { AcceptedItemsManager } from "@/components/admin/accepted-items-manager";
import { CapitalPoolBar } from "@/components/admin/capital-pool-bar";
import { LoanManager } from "@/components/admin/loan-manager";
import { NewLoanSheet } from "@/components/admin/new-loan-sheet";
import { CashDropLogo } from "@/components/brand/cashdrop-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getAdminAcceptedItems, getAdminDashboardData } from "@/db/queries";
import { getAdminSession } from "@/lib/auth";
import { getPublicSiteConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/login");
  }

  const [
    { dbConfigured, metrics, activeLoans, forSaleItems, historyItems },
    acceptedItems,
  ] = await Promise.all([getAdminDashboardData(), getAdminAcceptedItems()]);

  const config = getPublicSiteConfig();
  const brandName = config.brandName;

  return (
    <div className="min-h-screen bg-slate-50/70">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <CashDropLogo className="size-9 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-900">
                  {brandName} — Admin Vault
                </h1>
                <Badge variant="secondary" className="hidden gap-1 sm:inline-flex">
                  <ShieldCheck className="size-3 text-emerald-600" />
                  {session.sub}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Capital Pool Control, Loan Receipts &amp; Thrift Store Inventory
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/">
                <ExternalLink className="size-3.5" />
                Public Storefront
              </Link>
            </Button>

            <NewLoanSheet
              availableCashToLend={metrics.availableCashToLend}
              dbConfigured={dbConfigured}
            />

            <form action={logoutAction}>
              <Button type="submit" variant="ghost" size="sm">
                <LogOut className="size-3.5" />
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {!dbConfigured && (
          <Card className="border-amber-300 bg-amber-50">
            <CardContent className="flex items-start gap-3 py-4 text-sm text-amber-950">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">
                  Database Connection Required for Persistence
                </p>
                <p className="text-xs text-amber-900">
                  Add your Neon Serverless PostgreSQL <code className="font-mono">DATABASE_URL</code>{" "}
                  and <code className="font-mono">DIRECT_URL</code> to{" "}
                  <code className="font-mono">.env</code> and run{" "}
                  <code className="font-mono">npm run db:migrate</code> to enable
                  live loan intake and inventory transitions.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <CapitalPoolBar metrics={metrics} />

        <Tabs defaultValue="loans" className="space-y-4">
          <div className="overflow-x-auto border-b border-slate-200">
            <TabsList
              variant="line"
              className="h-11 w-fit justify-start gap-2 rounded-none bg-transparent p-0 sm:gap-4"
            >
              <TabsTrigger
                value="loans"
                className="flex-none gap-2 rounded-none px-2.5 py-2 text-sm font-semibold data-active:text-emerald-700 after:bottom-0 after:bg-emerald-600"
              >
                <ClipboardList className="size-4" />
                Loan &amp; Inventory Manager
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {activeLoans.length + forSaleItems.length + historyItems.length}
                </Badge>
              </TabsTrigger>
              <TabsTrigger
                value="accepted-items"
                className="flex-none gap-2 rounded-none px-2.5 py-2 text-sm font-semibold data-active:text-emerald-700 after:bottom-0 after:bg-emerald-600"
              >
                <ListChecks className="size-4" />
                Accepted Items &amp; Price Guide
                <Badge variant="secondary" className="font-mono text-[11px]">
                  {acceptedItems.length}
                </Badge>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="loans" className="mt-0">
            <LoanManager
              activeLoans={activeLoans}
              forSaleItems={forSaleItems}
              historyItems={historyItems}
            />
          </TabsContent>

          <TabsContent value="accepted-items" className="mt-0">
            <AcceptedItemsManager
              items={acceptedItems}
              dbConfigured={dbConfigured}
            />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
