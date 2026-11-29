"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  ImagePlus,
  Loader2,
  MessageCircle,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createLoanAction } from "@/actions/loans";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import type { AdminItemDTO } from "@/db/queries";
import { compressImageToJpeg } from "@/lib/image-compress";
import { generateCollateralReceiptPdf } from "@/lib/pdf-receipt";
import {
  buildWhatsAppUrl,
  calculateLoanOffer,
  formatLkr,
  MAX_LOAN_DAYS,
  MIN_ASSET_VALUE_LKR,
  MIN_LOAN_DAYS,
  type LoanPlanType,
} from "@/lib/pricing";

const MAX_IMAGES = 4;

interface UploadedPhoto {
  dataUrl: string;
  sizeKb: number;
}

interface NewLoanSheetProps {
  availableCashToLend: number;
  dbConfigured: boolean;
}

function normalizeSriLankaLocalDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length > 9) {
    digits = digits.slice(2);
  }
  if (digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 9);
}

export function NewLoanSheet({
  availableCashToLend,
  dbConfigured,
}: NewLoanSheetProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [estimatedValue, setEstimatedValue] = useState<string>("6000");
  const [days, setDays] = useState<number>(7);
  const [planType, setPlanType] = useState<LoanPlanType>("PLAN_A");
  const [itemName, setItemName] = useState("");
  const [conditionNotes, setConditionNotes] = useState("");
  const [uploadedImages, setUploadedImages] = useState<UploadedPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [whatsappLocal, setWhatsappLocal] = useState("");

  const [createdLoan, setCreatedLoan] = useState<AdminItemDTO | null>(null);

  const parsedValue = Number.parseInt(estimatedValue, 10);
  const validValue =
    Number.isFinite(parsedValue) && parsedValue >= MIN_ASSET_VALUE_LKR
      ? parsedValue
      : MIN_ASSET_VALUE_LKR;

  const liveOffer = useMemo(
    () => calculateLoanOffer(validValue, days, planType),
    [validValue, days, planType]
  );

  const exceedsPool = liveOffer.principal > availableCashToLend;

  function resetForm() {
    setEstimatedValue("6000");
    setDays(7);
    setPlanType("PLAN_A");
    setItemName("");
    setConditionNotes("");
    setUploadedImages([]);
    setCustomerName("");
    setStudentId("");
    setWhatsappLocal("");
    setCreatedLoan(null);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) {
      return;
    }

    const remainingSlots = MAX_IMAGES - uploadedImages.length;
    if (remainingSlots <= 0) {
      toast.warning(`Maximum ${MAX_IMAGES} photos allowed per item.`);
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      toast.warning(
        `Only ${remainingSlots} more photo(s) allowed (max ${MAX_IMAGES}). Extra files skipped.`
      );
    }

    setCompressing(true);
    try {
      const processed: UploadedPhoto[] = [];
      for (const file of filesToProcess) {
        const compressed = await compressImageToJpeg(file);
        processed.push(compressed);
      }
      setUploadedImages((prev) => [...prev, ...processed].slice(0, MAX_IMAGES));
      toast.success(
        `Added ${processed.length} photo(s) (${processed
          .map((p) => `${p.sizeKb} KB`)
          .join(", ")}).`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to process image."
      );
    } finally {
      setCompressing(false);
    }
  }

  function removePhoto(index: number) {
    setUploadedImages((prev) => prev.filter((_, idx) => idx !== index));
  }

  function buildBorrowerWhatsAppUrl(loan: AdminItemDTO): string {
    const dueStr = new Date(loan.dueDate).toLocaleDateString("en-LK", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
    const text = [
      `Hi ${loan.customerName}, your collateral loan (${loan.loanCode}) is confirmed!`,
      `• Item: ${loan.itemName}`,
      `• Cash Disbursed: ${formatLkr(loan.cashGiven)}`,
      `• Agreed Repayment: ${formatLkr(loan.repaymentDue)}`,
      `• Due Date: ${dueStr} (before 23:59 / 11:59 PM)`,
      ``,
      `Please find your PDF Collateral Receipt attached above.`,
    ].join("\n");
    return buildWhatsAppUrl(loan.whatsappNumber, text);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dbConfigured) {
      toast.error("Database is not configured. Add DATABASE_URL to .env.");
      return;
    }
    if (exceedsPool) {
      toast.error(
        `Insufficient pool funds. Available: ${formatLkr(availableCashToLend)}.`
      );
      return;
    }
    if (uploadedImages.length === 0) {
      toast.error("Please upload at least 1 collateral item photo.");
      return;
    }
    if (!/^7\d{8}$/.test(whatsappLocal)) {
      toast.error("Enter the 9 digits after +94 (e.g. 771234567).");
      return;
    }

    startTransition(async () => {
      const imageUrls = uploadedImages.map((img) => img.dataUrl);
      const result = await createLoanAction({
        estimatedValue: parsedValue,
        days,
        planType,
        itemName,
        conditionNotes,
        imageData: imageUrls[0],
        images: imageUrls,
        customerName,
        studentId,
        whatsappNumber: `94${whatsappLocal}`,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      const loan = result.data;
      setCreatedLoan(loan);

      try {
        await generateCollateralReceiptPdf(loan);
      } catch {
        toast.warning("Loan saved, but PDF download failed. Use re-download button.");
      }

      const waUrl = buildBorrowerWhatsAppUrl(loan);
      toast.success(`Loan ${loan.loanCode} created & PDF receipt downloaded.`, {
        duration: 10000,
        action: {
          label: "Open Borrower WhatsApp",
          onClick: () => window.open(waUrl, "_blank", "noopener,noreferrer"),
        },
      });

      router.refresh();
    });
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          resetForm();
        }
      }}
    >
      <SheetTrigger asChild>
        <Button className="bg-emerald-600 text-white hover:bg-emerald-700">
          <Plus className="size-4" />
          New Loan + PDF Receipt
        </Button>
      </SheetTrigger>

      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="border-b pb-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs">
              Pool Available: {formatLkr(availableCashToLend)}
            </Badge>
          </div>
          <SheetTitle className="text-lg font-bold">
            Disburse New Collateral Loan
          </SheetTitle>
          <SheetDescription>
            Server-side pricing and capital pool limits are enforced before
            generating the PDF collateral receipt.
          </SheetDescription>
        </SheetHeader>

        {createdLoan ? (
          <div className="space-y-5 p-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
                <div className="space-y-1">
                  <p className="font-semibold text-emerald-950">
                    Loan {createdLoan.loanCode} Recorded &amp; Receipt Downloaded
                  </p>
                  <p className="text-xs text-emerald-900">
                    Disbursed {formatLkr(createdLoan.cashGiven)} to{" "}
                    {createdLoan.customerName} ({createdLoan.studentId}).
                    Repayment due:{" "}
                    <span className="font-mono font-semibold">
                      {formatLkr(createdLoan.repaymentDue)}
                    </span>
                    .
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void generateCollateralReceiptPdf(createdLoan)}
              >
                <FileDown className="size-4" />
                Re-download Receipt PDF
              </Button>
              <Button
                asChild
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                <a
                  href={buildBorrowerWhatsAppUrl(createdLoan)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="size-4" />
                  Open Borrower WhatsApp
                </a>
              </Button>
            </div>

            <Separator />

            <div className="flex justify-between">
              <Button type="button" variant="ghost" onClick={resetForm}>
                Create Another Loan
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 p-4">
            {/* Pricing Inputs */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="intake-value">
                  Estimated Value V (LKR)
                </Label>
                <Input
                  id="intake-value"
                  type="number"
                  min={MIN_ASSET_VALUE_LKR}
                  step={50}
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="intake-plan">Lending Plan</Label>
                <Select
                  value={planType}
                  onValueChange={(val) => setPlanType(val as LoanPlanType)}
                >
                  <SelectTrigger id="intake-plan" className="w-full">
                    <SelectValue placeholder="Choose plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PLAN_A">
                      Plan A — Max Cash Today (55% LTV)
                    </SelectItem>
                    <SelectItem value="PLAN_B">
                      Plan B — Easy Flat Payback (1%/day)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="intake-days">Loan Duration (Days)</Label>
                <Badge variant="secondary" className="font-mono text-xs">
                  {days} Day(s)
                </Badge>
              </div>
              <Slider
                id="intake-days"
                min={MIN_LOAN_DAYS}
                max={MAX_LOAN_DAYS}
                step={1}
                value={[days]}
                onValueChange={(vals) => {
                  if (typeof vals[0] === "number") {
                    setDays(vals[0]);
                  }
                }}
              />
            </div>

            {/* Live Calculation Preview */}
            <div
              className={`rounded-lg border p-3 text-xs ${
                exceedsPool
                  ? "border-destructive/50 bg-destructive/5"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <span className="text-muted-foreground">Cash Given (P)</span>
                  <p className="font-mono text-sm font-bold text-slate-900">
                    {formatLkr(liveOffer.principal)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Fee (F)</span>
                  <p className="font-mono text-sm font-semibold text-slate-800">
                    {formatLkr(liveOffer.fee)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Repayment (R)</span>
                  <p className="font-mono text-sm font-bold text-emerald-700">
                    {formatLkr(liveOffer.repaymentDue)}
                  </p>
                </div>
              </div>
              {exceedsPool && (
                <p className="mt-2 flex items-center gap-1.5 font-medium text-destructive">
                  <AlertTriangle className="size-3.5 shrink-0" />
                  Exceeds Available Capital Pool ({formatLkr(availableCashToLend)}).
                  Lower value or switch plan.
                </p>
              )}
            </div>

            <Separator />

            {/* Collateral Details */}
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="intake-item-name">Collateral Item Name</Label>
                <Input
                  id="intake-item-name"
                  placeholder="e.g. Casio fx-991EX Scientific Calculator"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="intake-condition">
                  Condition Notes &amp; Serial Number
                </Label>
                <Textarea
                  id="intake-condition"
                  placeholder="Scratch-free screen, original cover, S/N 482910..."
                  rows={2}
                  value={conditionNotes}
                  onChange={(e) => setConditionNotes(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="intake-photo">
                    Collateral Photos (Max {MAX_IMAGES}, auto-compressed)
                  </Label>
                  <Badge variant="outline" className="font-mono text-xs">
                    {uploadedImages.length} / {MAX_IMAGES} photos
                  </Badge>
                </div>
                <Input
                  id="intake-photo"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageUpload}
                  disabled={compressing || uploadedImages.length >= MAX_IMAGES}
                />
                {compressing && (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" />
                    Compressing image(s) for object storage &amp; PDF receipt...
                  </p>
                )}
                {uploadedImages.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {uploadedImages.map((photo, index) => (
                      <div
                        key={`${index}-${photo.sizeKb}`}
                        className="relative h-28 overflow-hidden rounded-lg border bg-slate-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.dataUrl}
                          alt={`Collateral preview ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute top-1.5 left-1.5 flex gap-1">
                          {index === 0 && (
                            <Badge className="bg-slate-900/85 text-[10px] text-white">
                              Cover
                            </Badge>
                          )}
                          <Badge
                            variant="secondary"
                            className="bg-white/90 font-mono text-[10px]"
                          >
                            {photo.sizeKb} KB
                          </Badge>
                        </div>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="destructive"
                          aria-label={`Remove photo ${index + 1}`}
                          onClick={() => removePhoto(index)}
                          className="absolute top-1.5 right-1.5 bg-white/95 hover:bg-destructive hover:text-white"
                        >
                          <X className="size-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex h-20 items-center justify-center gap-2 rounded-lg border border-dashed text-xs text-muted-foreground">
                    <ImagePlus className="size-4" />
                    Upload up to {MAX_IMAGES} clear photos (front, back, serial)
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Borrower Identity */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="intake-customer">Borrower Full Name</Label>
                <Input
                  id="intake-customer"
                  placeholder="e.g. Nimal Perera"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="intake-student-id">University Student ID</Label>
                <Input
                  id="intake-student-id"
                  placeholder="e.g. 210456A"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="intake-whatsapp">WhatsApp Number</Label>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="h-8 shrink-0 px-2.5 font-mono text-xs font-semibold text-slate-800"
                  >
                    +94
                  </Badge>
                  <Input
                    id="intake-whatsapp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={12}
                    placeholder="771234567"
                    value={whatsappLocal}
                    onChange={(e) =>
                      setWhatsappLocal(
                        normalizeSriLankaLocalDigits(e.target.value)
                      )
                    }
                    className="font-mono"
                    required
                  />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Country code +94 is fixed — enter the 9 digits after it (e.g.
                  771234567).
                </p>
              </div>
            </div>

            <SheetFooter className="border-t pt-4">
              <Button
                type="submit"
                size="lg"
                className="w-full bg-slate-900 text-white hover:bg-slate-800"
                disabled={isPending || compressing || exceedsPool || !dbConfigured}
              >
                {isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving Loan &amp; Generating PDF...
                  </>
                ) : (
                  "Confirm Loan & Download PDF Receipt"
                )}
              </Button>
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
