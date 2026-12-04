"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  CheckCheck,
  FileDown,
  Loader2,
  MessageCircle,
  ShoppingBag,
  Store,
} from "lucide-react";
import { toast } from "sonner";
import {
  extendLoanAction,
  markItemSoldAction,
  markLoanRepaidAction,
  moveLoanToStoreAction,
} from "@/actions/loans";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AdminItemDTO } from "@/db/queries";
import {
  generateCollateralReceiptPdf,
  generateExtensionAddendumPdf,
} from "@/lib/pdf-receipt";
import {
  buildWhatsAppUrl,
  calculateLoanExtension,
  calculateSuggestedResalePrice,
  formatLkr,
} from "@/lib/pricing";

interface LoanManagerProps {
  activeLoans: AdminItemDTO[];
  forSaleItems: AdminItemDTO[];
  historyItems: AdminItemDTO[];
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-LK", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function getDueStatus(dueDateIso: string): {
  isOverdue: boolean;
  daysDelta: number;
} {
  const now = Date.now();
  const due = new Date(dueDateIso).getTime();
  const diffDays = Math.ceil((due - now) / 86_400_000);
  return {
    isOverdue: due < now,
    daysDelta: diffDays,
  };
}

export function LoanManager({
  activeLoans,
  forSaleItems,
  historyItems,
}: LoanManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // AlertDialog states
  const [repayTarget, setRepayTarget] = useState<AdminItemDTO | null>(null);
  const [soldTarget, setSoldTarget] = useState<AdminItemDTO | null>(null);

  // Dialog states
  const [extendTarget, setExtendTarget] = useState<AdminItemDTO | null>(null);
  const [extraDaysInput, setExtraDaysInput] = useState<string>("7");

  const [storeTarget, setStoreTarget] = useState<AdminItemDTO | null>(null);
  const [resalePriceInput, setResalePriceInput] = useState<string>("");

  const parsedExtraDays = Number.parseInt(extraDaysInput, 10);
  const validExtraDays =
    Number.isInteger(parsedExtraDays) &&
    parsedExtraDays >= 1 &&
    parsedExtraDays <= 30
      ? parsedExtraDays
      : 1;

  const extendPreview = useMemo(() => {
    if (!extendTarget) {
      return null;
    }
    return calculateLoanExtension({
      planType: extendTarget.planType,
      cashGiven: extendTarget.cashGiven,
      currentDays: extendTarget.days,
      currentDueDate: new Date(extendTarget.dueDate),
      currentRepaymentDue: extendTarget.repaymentDue,
      extraDays: validExtraDays,
    });
  }, [extendTarget, validExtraDays]);

  function openExtendDialog(loan: AdminItemDTO) {
    setExtendTarget(loan);
    setExtraDaysInput("7");
  }

  function openStoreDialog(loan: AdminItemDTO) {
    setStoreTarget(loan);
    setResalePriceInput(
      String(calculateSuggestedResalePrice(loan.estimatedValue))
    );
  }

  function handleMarkRepaid() {
    if (!repayTarget) return;
    const target = repayTarget;
    startTransition(async () => {
      const res = await markLoanRepaidAction({ itemId: target.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `${target.loanCode} marked REPAID (${formatLkr(target.repaymentDue)} returned to pool).`
      );
      setRepayTarget(null);
      router.refresh();
    });
  }

  function handleExtendLoan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!extendTarget) return;
    const target = extendTarget;

    startTransition(async () => {
      const res = await extendLoanAction({
        itemId: target.id,
        extraDays: parsedExtraDays,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      const { item, summary } = res.data;
      try {
        generateExtensionAddendumPdf(item, summary);
      } catch {
        toast.warning("Loan extended, but PDF addendum download failed.");
      }

      const waUrl = buildWhatsAppUrl(
        item.whatsappNumber,
        `Hi ${item.customerName}, your loan ${item.loanCode} (${item.itemName}) has been extended by ${summary.extraDays} day(s). New Due Date: ${formatShortDate(summary.newDueDate)}. Updated Repayment Due: ${formatLkr(summary.newRepaymentDue)}. Updated PDF addendum attached.`
      );

      toast.success(
        `${item.loanCode} extended by ${summary.extraDays} day(s). Addendum PDF downloaded.`,
        {
          duration: 10000,
          action: {
            label: "Open Borrower WhatsApp",
            onClick: () => window.open(waUrl, "_blank", "noopener,noreferrer"),
          },
        }
      );

      setExtendTarget(null);
      router.refresh();
    });
  }

  function handleMoveToStore(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!storeTarget) return;
    const target = storeTarget;
    const parsedPrice = Number.parseInt(resalePriceInput, 10);

    startTransition(async () => {
      const res = await moveLoanToStoreAction({
        itemId: target.id,
        resalePrice: parsedPrice,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `${target.loanCode} moved to Public Thrift Store at ${formatLkr(parsedPrice)}.`
      );
      setStoreTarget(null);
      router.refresh();
    });
  }

  function handleMarkSold() {
    if (!soldTarget) return;
    const target = soldTarget;
    startTransition(async () => {
      const res = await markItemSoldAction({ itemId: target.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        `${target.loanCode} marked SOLD (${formatLkr(target.resalePrice ?? 0)} returned to pool).`
      );
      setSoldTarget(null);
      router.refresh();
    });
  }

  return (
    <Card className="border-slate-200/90 bg-white">
      <CardHeader className="border-b pb-4">
        <CardTitle className="text-lg font-bold">
          Loan &amp; Inventory Lifecycle Manager
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-5">
        <Tabs defaultValue="ACTIVE" className="space-y-4">
          <TabsList className="grid w-full max-w-lg grid-cols-3">
            <TabsTrigger value="ACTIVE" className="gap-1.5">
              Active Loans
              <Badge variant="secondary" className="font-mono text-[11px]">
                {activeLoans.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="FOR_SALE" className="gap-1.5">
              For Sale
              <Badge variant="secondary" className="font-mono text-[11px]">
                {forSaleItems.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="HISTORY" className="gap-1.5">
              History
              <Badge variant="secondary" className="font-mono text-[11px]">
                {historyItems.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          {/* ACTIVE TAB */}
          <TabsContent value="ACTIVE">
            {activeLoans.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                No active collateral loans right now. Use &ldquo;New Loan + PDF
                Receipt&rdquo; to disburse one.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead>Loan &amp; Item</TableHead>
                      <TableHead>Borrower</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead className="text-right">Cash Given</TableHead>
                      <TableHead className="text-right">Repay Due</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeLoans.map((loan) => {
                      const { isOverdue, daysDelta } = getDueStatus(loan.dueDate);
                      const borrowerWaUrl = buildWhatsAppUrl(
                        loan.whatsappNumber,
                        `Hi ${loan.customerName}, reminder regarding your campus loan ${loan.loanCode} (${loan.itemName}). Agreed repayment ${formatLkr(loan.repaymentDue)} is due on ${formatShortDate(loan.dueDate)}.`
                      );

                      return (
                        <TableRow key={loan.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={loan.imageData}
                                alt={loan.itemName}
                                className="size-10 shrink-0 rounded-md border object-cover"
                              />
                              <div className="min-w-[140px]">
                                <div className="flex items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className="font-mono text-[11px]"
                                  >
                                    {loan.loanCode}
                                  </Badge>
                                  <Badge
                                    variant="secondary"
                                    className="text-[10px]"
                                  >
                                    {loan.planType === "PLAN_A"
                                      ? "Plan A"
                                      : "Plan B"}
                                  </Badge>
                                  {loan.images.length > 1 && (
                                    <Badge
                                      variant="outline"
                                      className="font-mono text-[10px]"
                                    >
                                      {loan.images.length} photos
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-1 font-medium text-slate-900">
                                  {loan.itemName}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell>
                            <p className="font-medium text-slate-900">
                              {loan.customerName}
                            </p>
                            <p className="font-mono text-xs text-muted-foreground">
                              {loan.studentId} · +{loan.whatsappNumber}
                            </p>
                          </TableCell>

                          <TableCell>
                            <div className="space-y-1">
                              <p className="font-mono text-xs font-medium">
                                {formatShortDate(loan.dueDate)} ({loan.days}d)
                              </p>
                              {isOverdue ? (
                                <Badge variant="destructive" className="text-[10px]">
                                  OVERDUE ({Math.abs(daysDelta)}d)
                                </Badge>
                              ) : daysDelta <= 2 ? (
                                <Badge
                                  variant="outline"
                                  className="border-amber-500 text-[10px] text-amber-700"
                                >
                                  Due Soon ({daysDelta}d)
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-[10px]">
                                  {daysDelta}d left
                                </Badge>
                              )}
                            </div>
                          </TableCell>

                          <TableCell className="text-right font-mono text-xs font-medium">
                            {formatLkr(loan.cashGiven)}
                          </TableCell>

                          <TableCell className="text-right font-mono text-sm font-bold text-emerald-700">
                            {formatLkr(loan.repaymentDue)}
                          </TableCell>

                          <TableCell>
                            <div className="flex flex-wrap justify-end gap-1.5">
                              <Button
                                type="button"
                                size="xs"
                                variant="ghost"
                                title="Download Receipt PDF"
                                onClick={() => void generateCollateralReceiptPdf(loan)}
                              >
                                <FileDown className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="ghost"
                                title="Message Borrower on WhatsApp"
                                asChild
                              >
                                <a
                                  href={borrowerWaUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <MessageCircle className="size-3.5 text-emerald-600" />
                                </a>
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                onClick={() => openExtendDialog(loan)}
                              >
                                <CalendarPlus className="size-3.5" />
                                Extend
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                className="border-amber-300 text-amber-800 hover:bg-amber-50"
                                onClick={() => openStoreDialog(loan)}
                              >
                                <Store className="size-3.5" />
                                Default
                              </Button>
                              <Button
                                type="button"
                                size="xs"
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                                onClick={() => setRepayTarget(loan)}
                              >
                                <CheckCheck className="size-3.5" />
                                Repaid
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          {/* FOR_SALE TAB */}
          <TabsContent value="FOR_SALE">
            {forSaleItems.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                No defaulted collateral currently listed on the Campus Thrift
                Store.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead>Item</TableHead>
                      <TableHead>Original Borrower</TableHead>
                      <TableHead className="text-right">Principal Tied</TableHead>
                      <TableHead className="text-right">Store Price</TableHead>
                      <TableHead className="text-right">Est. Margin</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {forSaleItems.map((item) => {
                      const margin = (item.resalePrice ?? 0) - item.cashGiven;
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={item.imageData}
                                alt={item.itemName}
                                className="size-10 shrink-0 rounded-md border object-cover"
                              />
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <Badge
                                    variant="outline"
                                    className="font-mono text-[11px]"
                                  >
                                    {item.loanCode}
                                  </Badge>
                                  {item.images.length > 1 && (
                                    <Badge
                                      variant="secondary"
                                      className="font-mono text-[10px]"
                                    >
                                      {item.images.length} photos
                                    </Badge>
                                  )}
                                </div>
                                <p className="mt-0.5 font-medium text-slate-900">
                                  {item.itemName}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {item.customerName} ({item.studentId})
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {formatLkr(item.cashGiven)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-sm font-bold text-indigo-700">
                            {formatLkr(item.resalePrice ?? 0)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold">
                            <span
                              className={
                                margin >= 0
                                  ? "text-emerald-700"
                                  : "text-destructive"
                              }
                            >
                              {margin >= 0 ? "+" : ""}
                              {formatLkr(margin)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              size="xs"
                              className="bg-slate-900 text-white hover:bg-slate-800"
                              onClick={() => setSoldTarget(item)}
                            >
                              <ShoppingBag className="size-3.5" />
                              Mark Sold
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          {/* HISTORY TAB */}
          <TabsContent value="HISTORY">
            {historyItems.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                No settled loans or thrift sales recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70">
                      <TableHead>Record</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Borrower</TableHead>
                      <TableHead className="text-right">Cash Given</TableHead>
                      <TableHead className="text-right">Collected</TableHead>
                      <TableHead className="text-right">Net P/L</TableHead>
                      <TableHead className="text-right">Settled</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyItems.map((item) => {
                      const collected =
                        item.status === "REPAID"
                          ? item.repaymentDue
                          : (item.resalePrice ?? 0);
                      const net = collected - item.cashGiven;
                      return (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant="outline"
                                className="font-mono text-[11px]"
                              >
                                {item.loanCode}
                              </Badge>
                              <span className="font-medium text-slate-900">
                                {item.itemName}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                item.status === "REPAID"
                                  ? "default"
                                  : "secondary"
                              }
                              className={
                                item.status === "REPAID"
                                  ? "bg-emerald-600 text-white"
                                  : ""
                              }
                            >
                              {item.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {item.customerName} ({item.studentId})
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs">
                            {formatLkr(item.cashGiven)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold">
                            {formatLkr(collected)}
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-bold">
                            <span
                              className={
                                net >= 0
                                  ? "text-emerald-700"
                                  : "text-destructive"
                              }
                            >
                              {net >= 0 ? "+" : ""}
                              {formatLkr(net)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-muted-foreground">
                            {formatShortDate(item.updatedAt)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      {/* Mark Repaid AlertDialog */}
      <AlertDialog
        open={Boolean(repayTarget)}
        onOpenChange={(open) => !open && setRepayTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirm Full Repayment ({repayTarget?.loanCode})
            </AlertDialogTitle>
            <AlertDialogDescription>
              Confirm that{" "}
              <span className="font-semibold text-slate-900">
                {repayTarget?.customerName}
              </span>{" "}
              has paid the full agreed amount of{" "}
              <span className="font-mono font-bold text-emerald-700">
                {repayTarget ? formatLkr(repayTarget.repaymentDue) : ""}
              </span>{" "}
              (early repayment still requires full agreed payback). This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkRepaid}
              disabled={isPending}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Confirm Repaid
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mark Sold AlertDialog */}
      <AlertDialog
        open={Boolean(soldTarget)}
        onOpenChange={(open) => !open && setSoldTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Confirm Thrift Sale ({soldTarget?.loanCode})
            </AlertDialogTitle>
            <AlertDialogDescription>
              Mark <span className="font-semibold">{soldTarget?.itemName}</span>{" "}
              as <span className="font-mono font-semibold">SOLD</span> for{" "}
              <span className="font-mono font-bold text-indigo-700">
                {soldTarget ? formatLkr(soldTarget.resalePrice ?? 0) : ""}
              </span>
              ? The item will be removed from the public store and proceeds will
              return to Available Cash to Lend.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleMarkSold}
              disabled={isPending}
              className="bg-slate-900 text-white hover:bg-slate-800"
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Confirm Sale
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Extend Loan Dialog */}
      <Dialog
        open={Boolean(extendTarget)}
        onOpenChange={(open) => !open && setExtendTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Extend Loan ({extendTarget?.loanCode})
            </DialogTitle>
            <DialogDescription>
              Add extra days to {extendTarget?.itemName}. Recalculates repayment
              due using {extendTarget?.planType === "PLAN_A" ? "Plan A" : "Plan B"}{" "}
              and downloads an updated PDF addendum.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleExtendLoan} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="extend-days-input">Extra Days (1–30)</Label>
              <Input
                id="extend-days-input"
                type="number"
                min={1}
                max={30}
                value={extraDaysInput}
                onChange={(e) => setExtraDaysInput(e.target.value)}
                required
              />
            </div>

            {extendTarget && extendPreview && (
              <div className="space-y-2 rounded-lg border bg-slate-50 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">New Total Duration</span>
                  <span className="font-mono font-semibold">
                    {extendPreview.newTotalDays} Days
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">New Due Date</span>
                  <span className="font-mono font-semibold">
                    {formatShortDate(extendPreview.newDueDate.toISOString())}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Additional Fee</span>
                  <span className="font-mono font-semibold text-amber-700">
                    +{formatLkr(extendPreview.additionalFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-semibold text-slate-900">
                    Updated Repayment Due
                  </span>
                  <span className="font-mono text-sm font-bold text-emerald-700">
                    {formatLkr(extendPreview.newRepaymentDue)}
                  </span>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setExtendTarget(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                Save Extension &amp; PDF
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Default -> Move to Store Dialog */}
      <Dialog
        open={Boolean(storeTarget)}
        onOpenChange={(open) => !open && setStoreTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Move Defaulted Collateral to Thrift Store ({storeTarget?.loanCode})
            </DialogTitle>
            <DialogDescription>
              Pre-filled at 75% of estimated asset value (
              {storeTarget ? formatLkr(storeTarget.estimatedValue) : ""}). Once
              confirmed, {storeTarget?.itemName} immediately appears on the public
              storefront without borrower details.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleMoveToStore} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resale-price-input">
                Public Thrift Store Price (LKR)
              </Label>
              <Input
                id="resale-price-input"
                type="number"
                min={100}
                step={50}
                value={resalePriceInput}
                onChange={(e) => setResalePriceInput(e.target.value)}
                className="font-mono font-semibold"
                required
              />
              {storeTarget && (
                <p className="text-xs text-muted-foreground">
                  Principal to recover: {formatLkr(storeTarget.cashGiven)} ·
                  Suggested 75% resale:{" "}
                  {formatLkr(
                    calculateSuggestedResalePrice(storeTarget.estimatedValue)
                  )}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStoreTarget(null)}
                disabled={isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isPending}
              >
                {isPending && <Loader2 className="size-4 animate-spin" />}
                Confirm Default &amp; List Publicly
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
