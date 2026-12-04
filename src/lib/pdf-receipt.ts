"use client";

import { jsPDF } from "jspdf";
import type { ExtensionSummary } from "@/actions/loans";
import type { AdminItemDTO } from "@/db/queries";
import { getPublicSiteConfig } from "@/lib/config";
import { formatLkr } from "@/lib/pricing";

const _pdfCfg = getPublicSiteConfig();
const BRAND_NAME = _pdfCfg.brandName;
const STORE_NAME = `${_pdfCfg.universityShortName} Thrift Store`;

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-LK", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateOnly(iso: string): string {
  return new Date(iso).toLocaleDateString("en-LK", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function getPlanLabel(planType: "PLAN_A" | "PLAN_B"): string {
  return planType === "PLAN_A"
    ? "Plan A — Max Cash Today"
    : "Plan B — Easy Flat Payback";
}

function detectImageFormat(dataUrl: string): "JPEG" | "PNG" | "WEBP" | null {
  if (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) {
    return "JPEG";
  }
  if (dataUrl.startsWith("data:image/png")) {
    return "PNG";
  }
  if (dataUrl.startsWith("data:image/webp")) {
    return "WEBP";
  }
  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read image blob."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image blob."));
    reader.readAsDataURL(blob);
  });
}

async function resolveImageForPdf(imageUrl: string): Promise<{
  dataUrl: string;
  format: "JPEG" | "PNG" | "WEBP";
} | null> {
  const directFormat = detectImageFormat(imageUrl);
  if (directFormat) {
    return { dataUrl: imageUrl, format: directFormat };
  }

  if (imageUrl.startsWith("/api/objects/") || imageUrl.startsWith("https://")) {
    try {
      const response = await fetch(imageUrl, { credentials: "same-origin" });
      if (!response.ok) {
        return null;
      }
      const blob = await response.blob();
      const dataUrl = await blobToDataUrl(blob);
      const format = detectImageFormat(dataUrl);
      return format ? { dataUrl, format } : null;
    } catch {
      return null;
    }
  }

  return null;
}

export async function generateCollateralReceiptPdf(
  loan: AdminItemDTO
): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentWidth, 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(BRAND_NAME.toUpperCase(), margin + 5, y + 9);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("OFFICIAL COLLATERAL PAWN RECEIPT & BUY-BACK AGREEMENT", margin + 5, y + 16);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(loan.loanCode, pageWidth - margin - 5, y + 10, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`Issued: ${formatDateTime(loan.createdAt)}`, pageWidth - margin - 5, y + 16, {
    align: "right",
  });

  y += 28;
  doc.setTextColor(15, 23, 42);

  // Two-column section: Borrower Details + Collateral Item
  const boxHeight = 52;
  const halfWidth = (contentWidth - 6) / 2;

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, halfWidth, boxHeight, 2, 2, "FD");
  doc.roundedRect(margin + halfWidth + 6, y, halfWidth, boxHeight, 2, 2, "FD");

  // Left box: Borrower
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("BORROWER DETAILS", margin + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Full Name: ${loan.customerName}`, margin + 4, y + 15, {
    maxWidth: halfWidth - 8,
  });
  doc.text(`Student ID: ${loan.studentId}`, margin + 4, y + 24);
  doc.text(`WhatsApp: +${loan.whatsappNumber}`, margin + 4, y + 32);
  doc.text(`Plan: ${getPlanLabel(loan.planType)}`, margin + 4, y + 40, {
    maxWidth: halfWidth - 8,
  });

  // Right box: Collateral + Embedded Photo
  const rightX = margin + halfWidth + 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("COLLATERAL ASSET", rightX + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);

  const sourceImages = (
    loan.images && loan.images.length > 0 ? loan.images : [loan.imageData]
  ).slice(0, 4);
  const resolvedImages = (
    await Promise.all(sourceImages.map((url) => resolveImageForPdf(url)))
  ).filter((img): img is { dataUrl: string; format: "JPEG" | "PNG" | "WEBP" } =>
    Boolean(img)
  );
  const primaryImage = resolvedImages[0] ?? null;

  const textMaxWidth = primaryImage ? halfWidth - 38 : halfWidth - 8;
  doc.text(`Item: ${loan.itemName}`, rightX + 4, y + 15, {
    maxWidth: textMaxWidth,
  });
  doc.setFontSize(8.2);
  doc.text(`Condition: ${loan.conditionNotes}`, rightX + 4, y + 25, {
    maxWidth: textMaxWidth,
  });

  if (primaryImage) {
    try {
      doc.addImage(
        primaryImage.dataUrl,
        primaryImage.format,
        rightX + halfWidth - 32,
        y + 11,
        28,
        28
      );
    } catch {
      // Ignore malformed image data in PDF renderer while keeping receipt valid
    }
  }

  y += boxHeight + 8;

  // Financial Summary Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("LOAN TERMS & REPAYMENT SCHEDULE", margin, y);
  y += 4;

  const fee = Math.max(0, loan.repaymentDue - loan.cashGiven);
  const rows: [string, string][] = [
    ["Estimated Second-Hand Value (V)", formatLkr(loan.estimatedValue)],
    ["Cash Disbursed / Principal (P)", formatLkr(loan.cashGiven)],
    ["Service Fee (F)", formatLkr(fee)],
    ["Loan Duration (D)", `${loan.days} Day(s)`],
    [
      "Maturity / Due Date",
      `${formatDateOnly(loan.dueDate)} (before 23:59 / 11:59 PM)`,
    ],
    ["TOTAL AGREED REPAYMENT DUE (R)", formatLkr(loan.repaymentDue)],
  ];

  rows.forEach(([label, value], index) => {
    const isTotal = index === rows.length - 1;
    doc.setFillColor(isTotal ? 236 : index % 2 === 0 ? 248 : 255, isTotal ? 253 : index % 2 === 0 ? 250 : 255, isTotal ? 245 : index % 2 === 0 ? 252 : 255);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentWidth, 8.5, "FD");
    doc.setFont("helvetica", isTotal ? "bold" : "normal");
    doc.setFontSize(isTotal ? 9.5 : 9);
    doc.setTextColor(isTotal ? 6 : 30, isTotal ? 95 : 41, isTotal ? 70 : 59);
    doc.text(label, margin + 4, y + 5.7);
    doc.text(value, pageWidth - margin - 4, y + 5.7, { align: "right" });
    y += 8.5;
  });

  y += 8;

  // Forfeiture & Buy-Back Clause
  doc.setFillColor(254, 242, 242);
  doc.setDrawColor(248, 113, 113);
  doc.roundedRect(margin, y, contentWidth, 45, 2, 2, "FD");

  doc.setTextColor(153, 27, 27);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("FORFEITURE & BUY-BACK CLAUSE (READ CAREFULLY)", margin + 4, y + 7);

  doc.setTextColor(69, 10, 10);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  const dueDateLabel = formatDateOnly(loan.dueDate);
  const clauseText =
    `1. Fixed Agreed Payback & Cutoff Time: You must return the full agreed repayment amount of ${formatLkr(loan.repaymentDue)} on or before 23:59 (11:59 PM) on ${dueDateLabel}. Early repayment prior to ${dueDateLabel} still requires the full agreed amount of ${formatLkr(loan.repaymentDue)} (no partial-day fee rebates).\n` +
    `2. Extensions: Any extension must be requested via WhatsApp before 23:59 (11:59 PM) on ${dueDateLabel} and requires an updated written addendum.\n` +
    `3. Default & Ownership Transfer: Failure to return ${formatLkr(loan.repaymentDue)} in full before 23:59 (11:59 PM) on ${dueDateLabel} automatically forfeits buy-back rights and transfers full ownership of "${loan.itemName}" to ${BRAND_NAME} for public ${STORE_NAME} resale.`;
  doc.text(clauseText, margin + 4, y + 14, {
    maxWidth: contentWidth - 8,
    lineHeightFactor: 1.4,
  });

  if (resolvedImages.length > 1) {
    y += 52;
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(
      `ADDITIONAL COLLATERAL PHOTOS (${resolvedImages.length} total)`,
      margin,
      y
    );
    y += 4;
    const extraPhotos = resolvedImages.slice(1, 4);
    extraPhotos.forEach((img, idx) => {
      const boxX = margin + idx * 42;
      doc.setDrawColor(203, 213, 225);
      doc.rect(boxX, y, 36, 36);
      try {
        doc.addImage(img.dataUrl, img.format, boxX + 1, y + 1, 34, 34);
      } catch {
        // Ignore malformed image data in PDF renderer
      }
    });
  }

  doc.save(`Receipt-${loan.loanCode}.pdf`);
}

export function generateExtensionAddendumPdf(
  loan: AdminItemDTO,
  summary: ExtensionSummary
): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  doc.setFillColor(30, 41, 59);
  doc.rect(margin, y, contentWidth, 22, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(`${BRAND_NAME.toUpperCase()} — LOAN EXTENSION ADDENDUM`, margin + 5, y + 9);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Reference: ${loan.loanCode} | Issued: ${formatDateTime(new Date().toISOString())}`, margin + 5, y + 16);

  y += 30;
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text(`Borrower: ${loan.customerName} (${loan.studentId})`, margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Collateral Item: ${loan.itemName} | WhatsApp: +${loan.whatsappNumber}`, margin, y);
  y += 10;

  const rows: [string, string][] = [
    ["Previous Loan Duration", `${summary.previousDays} Day(s)`],
    ["Previous Due Date", formatDateOnly(summary.previousDueDate)],
    ["Previous Repayment Due", formatLkr(summary.previousRepaymentDue)],
    ["Extension Added", `+${summary.extraDays} Day(s)`],
    ["Additional Extension Fee", formatLkr(summary.additionalFee)],
    ["New Total Duration", `${summary.newTotalDays} Day(s)`],
    ["NEW MATURITY / DUE DATE", formatDateOnly(summary.newDueDate)],
    ["NEW AGREED REPAYMENT DUE (R)", formatLkr(summary.newRepaymentDue)],
  ];

  rows.forEach(([label, value], index) => {
    const isHighlight = index >= rows.length - 2;
    doc.setFillColor(isHighlight ? 239 : index % 2 === 0 ? 248 : 255, isHighlight ? 246 : index % 2 === 0 ? 250 : 255, isHighlight ? 255 : index % 2 === 0 ? 252 : 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, contentWidth, 9, "FD");
    doc.setFont("helvetica", isHighlight ? "bold" : "normal");
    doc.setFontSize(9.5);
    doc.text(label, margin + 4, y + 6);
    doc.text(value, pageWidth - margin - 4, y + 6, { align: "right" });
    y += 9;
  });

  y += 10;
  doc.setFillColor(254, 242, 242);
  doc.setDrawColor(248, 113, 113);
  doc.roundedRect(margin, y, contentWidth, 28, 2, 2, "FD");
  doc.setTextColor(153, 27, 27);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("UPDATED FORFEITURE NOTICE", margin + 4, y + 7);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(
    `All terms of the original collateral receipt remain in force. Failure to return the updated sum of ${formatLkr(summary.newRepaymentDue)} on or before 23:59 (11:59 PM) on ${formatDateOnly(summary.newDueDate)} transfers ownership of "${loan.itemName}" to ${BRAND_NAME} for ${STORE_NAME} sale.`,
    margin + 4,
    y + 14,
    { maxWidth: contentWidth - 8, lineHeightFactor: 1.4 }
  );

  doc.save(`Extension-${loan.loanCode}.pdf`);
}
