import { describe, expect, it } from "vitest";
import {
  formatPhoneDisplay,
  getPublicSiteConfig,
  normalizeWhatsAppPhone,
} from "./config";
import { DEFAULT_ACCEPTED_ITEMS } from "./default-accepted-items";
import {
  buildWhatsAppUrl,
  calculateCapitalPoolMetrics,
  calculateLoanExtension,
  calculateLoanOffer,
  calculatePlanA,
  calculatePlanB,
  calculateSuggestedResalePrice,
  formatLkr,
  formatLoanId,
  getPlanADailyRate,
  getPlanBAdjustedLtv,
} from "./pricing";
import {
  createAcceptedItemSchema,
  createLoanSchema,
  moveToStoreSchema,
} from "./validation";

describe("Pricing Engine — Plan A", () => {
  it("uses 1.0% daily rate for 1–7 days", () => {
    expect(getPlanADailyRate(1)).toBe(0.01);
    expect(getPlanADailyRate(7)).toBe(0.01);

    const offer = calculatePlanA(10000, 7);
    expect(offer.principal).toBe(5500);
    expect(offer.dailyRate).toBe(0.01);
    expect(offer.fee).toBe(385);
    expect(offer.repaymentDue).toBe(5885);
  });

  it("uses 1.2% daily rate for 8–14 days", () => {
    expect(getPlanADailyRate(8)).toBe(0.012);
    expect(getPlanADailyRate(14)).toBe(0.012);

    const offer = calculatePlanA(10000, 10);
    expect(offer.principal).toBe(5500);
    expect(offer.fee).toBe(660);
    expect(offer.repaymentDue).toBe(6160);
  });

  it("uses 1.5% daily rate for 15–30 days", () => {
    expect(getPlanADailyRate(15)).toBe(0.015);
    expect(getPlanADailyRate(30)).toBe(0.015);

    const offer = calculatePlanA(10000, 30);
    expect(offer.principal).toBe(5500);
    expect(offer.fee).toBe(2475);
    expect(offer.repaymentDue).toBe(7975);
  });

  it("enforces the LKR 100 minimum fee floor", () => {
    const offer = calculatePlanA(2000, 1);
    expect(offer.principal).toBe(1100);
    expect(offer.fee).toBe(100);
    expect(offer.repaymentDue).toBe(1200);
  });
});

describe("Pricing Engine — Plan B", () => {
  it("computes dynamic time-adjusted LTV down to the 40% floor", () => {
    expect(getPlanBAdjustedLtv(1)).toBe(0.595);
    expect(getPlanBAdjustedLtv(10)).toBe(0.55);
    expect(getPlanBAdjustedLtv(30)).toBe(0.45);
  });

  it("computes Plan B principal, 1% daily fee, and minimum fee floor", () => {
    const shortOffer = calculatePlanB(2000, 2);
    expect(shortOffer.ltvRatio).toBe(0.59);
    expect(shortOffer.principal).toBe(1180);
    expect(shortOffer.fee).toBe(100); // 1180 * 0.01 * 2 = 24 < 100 -> floor 100
    expect(shortOffer.repaymentDue).toBe(1280);

    const longOffer = calculatePlanB(10000, 20);
    expect(longOffer.ltvRatio).toBe(0.5);
    expect(longOffer.principal).toBe(5000);
    expect(longOffer.fee).toBe(1000);
    expect(longOffer.repaymentDue).toBe(6000);
  });

  it("rejects out-of-range inputs", () => {
    expect(() => calculateLoanOffer(1999, 7, "PLAN_A")).toThrow();
    expect(() => calculateLoanOffer(5000, 0, "PLAN_B")).toThrow();
    expect(() => calculateLoanOffer(5000, 31, "PLAN_A")).toThrow();
    expect(() => calculateLoanOffer(5000, 7.5, "PLAN_A")).toThrow();
  });
});

describe("Loan Extensions & Resale Pricing", () => {
  it("recalculates Plan A extension across rate tiers", () => {
    const initialDue = new Date("2026-06-10T00:00:00.000Z");
    const result = calculateLoanExtension({
      planType: "PLAN_A",
      cashGiven: 5500,
      currentDays: 7,
      currentDueDate: initialDue,
      currentRepaymentDue: 5885,
      extraDays: 7,
    });

    // Total days = 14 -> Plan A rate becomes 1.2%
    // New total fee = round(5500 * 0.012 * 14) = 924
    expect(result.newTotalDays).toBe(14);
    expect(result.dailyRate).toBe(0.012);
    expect(result.newTotalFee).toBe(924);
    expect(result.newRepaymentDue).toBe(6424);
    expect(result.additionalFee).toBe(539);
    expect(result.newDueDate.toISOString()).toBe("2026-06-17T00:00:00.000Z");
  });

  it("recalculates Plan B extension at 1% daily rate", () => {
    const initialDue = new Date("2026-06-10T00:00:00.000Z");
    const result = calculateLoanExtension({
      planType: "PLAN_B",
      cashGiven: 5000,
      currentDays: 10,
      currentDueDate: initialDue,
      currentRepaymentDue: 5500,
      extraDays: 5,
    });

    expect(result.newTotalDays).toBe(15);
    expect(result.dailyRate).toBe(0.01);
    expect(result.newTotalFee).toBe(750);
    expect(result.newRepaymentDue).toBe(5750);
    expect(result.additionalFee).toBe(250);
  });

  it("calculates 75% suggested resale price", () => {
    expect(calculateSuggestedResalePrice(10000)).toBe(7500);
    expect(calculateSuggestedResalePrice(4500)).toBe(3375);
  });
});

describe("Capital Pool Guardrails & Formatting", () => {
  it("computes locked, tied, realized profit, and available cash accurately", () => {
    const metrics = calculateCapitalPoolMetrics(
      [
        { status: "ACTIVE", cashGiven: 5500, repaymentDue: 5885, resalePrice: null },
        { status: "FOR_SALE", cashGiven: 4000, repaymentDue: 4400, resalePrice: 6000 },
        { status: "REPAID", cashGiven: 5000, repaymentDue: 5500, resalePrice: null }, // +500
        { status: "SOLD", cashGiven: 3000, repaymentDue: 3450, resalePrice: 4200 }, // +1200
      ],
      20000
    );

    expect(metrics.cashLockedActive).toBe(5500);
    expect(metrics.cashTiedForSale).toBe(4000);
    expect(metrics.realizedNetProfit).toBe(1700);
    // 20000 - 5500 - 4000 + 1700 = 12200
    expect(metrics.availableCashToLend).toBe(12200);
    expect(metrics.activeCount).toBe(1);
    expect(metrics.forSaleCount).toBe(1);
    expect(metrics.repaidCount).toBe(1);
    expect(metrics.soldCount).toBe(1);
  });

  it("handles negative realized profit if defaulted item sells below principal", () => {
    const metrics = calculateCapitalPoolMetrics(
      [{ status: "SOLD", cashGiven: 5000, repaymentDue: 5500, resalePrice: 4200 }],
      20000
    );
    expect(metrics.realizedNetProfit).toBe(-800);
    expect(metrics.availableCashToLend).toBe(19200);
  });

  it("formats loan IDs and LKR amounts", () => {
    expect(formatLoanId(1)).toBe("LN-1001");
    expect(formatLoanId(42)).toBe("LN-1042");
    expect(formatLkr(12500)).toBe("LKR 12,500");
    expect(formatLkr(-500)).toBe("-LKR 500");
  });
});

describe("Zod Validation Guards", () => {
  const validPayload = {
    estimatedValue: 12000,
    days: 14,
    planType: "PLAN_A",
    itemName: "Casio fx-991EX Scientific Calculator",
    conditionNotes: "Mint condition with protective slide cover",
    imageData: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    customerName: "Kasun Perera",
    studentId: "IT21045678",
    whatsappNumber: "94771234567",
  };

  it("accepts valid loan creation input", () => {
    const parsed = createLoanSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid WhatsApp formats and SVG XSS payloads", () => {
    const badWa = createLoanSchema.safeParse({
      ...validPayload,
      whatsappNumber: "0771234567",
    });
    expect(badWa.success).toBe(false);

    const svgImage = createLoanSchema.safeParse({
      ...validPayload,
      imageData: "data:image/svg+xml;base64,PHN2Zz4=",
    });
    expect(svgImage.success).toBe(false);
  });

  it("accepts /api/objects/<uuid>.jpg and rejects path traversal image keys", () => {
    const objectStorePayload = createLoanSchema.safeParse({
      ...validPayload,
      imageData: "/api/objects/550e8400-e29b-41d4-a716-446655440000.jpg",
    });
    expect(objectStorePayload.success).toBe(true);

    const traversalPayload = createLoanSchema.safeParse({
      ...validPayload,
      imageData: "/api/objects/../../etc/passwd",
    });
    expect(traversalPayload.success).toBe(false);
  });

  it("allows up to 4 images and rejects 5 images", () => {
    const fourImages = createLoanSchema.safeParse({
      ...validPayload,
      images: [
        validPayload.imageData,
        validPayload.imageData,
        validPayload.imageData,
        validPayload.imageData,
      ],
    });
    expect(fourImages.success).toBe(true);

    const fiveImages = createLoanSchema.safeParse({
      ...validPayload,
      images: [
        validPayload.imageData,
        validPayload.imageData,
        validPayload.imageData,
        validPayload.imageData,
        validPayload.imageData,
      ],
    });
    expect(fiveImages.success).toBe(false);
  });

  it("rejects negative resale prices", () => {
    const badPrice = moveToStoreSchema.safeParse({
      itemId: 1,
      resalePrice: -50,
    });
    expect(badPrice.success).toBe(false);
  });

  it("validates accepted item types cleanly", () => {
    const validCatalogItem = createAcceptedItemSchema.safeParse({
      name: "Wireless Earbuds",
      category: "Audio",
    });
    expect(validCatalogItem.success).toBe(true);

    const invalidEmpty = createAcceptedItemSchema.safeParse({
      name: "",
      category: "A",
    });
    expect(invalidEmpty.success).toBe(false);

    for (const item of DEFAULT_ACCEPTED_ITEMS) {
      expect(item.name.trim().length).toBeGreaterThanOrEqual(2);
      expect(item.category.trim().length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("Public Config & Contact Formatting", () => {
  it("normalizes and formats Sri Lankan WhatsApp numbers cleanly", () => {
    expect(normalizeWhatsAppPhone("0742959366")).toBe("94742959366");
    expect(normalizeWhatsAppPhone("742959366")).toBe("94742959366");
    expect(normalizeWhatsAppPhone("+94 074 295 9366")).toBe("94742959366");
    expect(normalizeWhatsAppPhone("0094742959366")).toBe("94742959366");
    expect(normalizeWhatsAppPhone("94742959366")).toBe("94742959366");

    expect(formatPhoneDisplay("0742959366")).toBe("+94 74 295 9366");
    expect(formatPhoneDisplay("94771234567")).toBe("+94 77 123 4567");
    expect(formatPhoneDisplay("")).toBe("Not configured");

    expect(buildWhatsAppUrl("0742959366", "Hi")).toBe(
      "https://wa.me/94742959366?text=Hi"
    );
  });

  it("provides University of Moratuwa and CashDrop defaults", () => {
    const cfg = getPublicSiteConfig();
    expect(cfg.universityName).toBeTruthy();
    expect(cfg.brandName).toBeTruthy();
    expect(cfg.minAssetValueLkr).toBeGreaterThanOrEqual(100);
    expect(cfg.maxLoanDays).toBeGreaterThanOrEqual(cfg.minLoanDays);
  });
});
