"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, isDatabaseConfigured } from "@/db";
import { serializeAdminItem, type AdminItemDTO } from "@/db/queries";
import { items } from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { uploadCollateralImageFromDataUrl } from "@/lib/object-store";
import {
  calculateCapitalPoolMetrics,
  calculateLoanExtension,
  calculateLoanOffer,
  formatLkr,
  getInitialPoolFromEnv,
} from "@/lib/pricing";
import {
  createLoanSchema,
  extendLoanSchema,
  itemIdSchema,
  moveToStoreSchema,
} from "@/lib/validation";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface ExtensionSummary {
  previousDueDate: string;
  previousRepaymentDue: number;
  previousDays: number;
  extraDays: number;
  additionalFee: number;
  newTotalDays: number;
  newDueDate: string;
  newRepaymentDue: number;
}

function ensureDbReady(): void {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "Database is not configured. Set DATABASE_URL in .env before performing mutations."
    );
  }
}

export async function createLoanAction(
  rawInput: unknown
): Promise<ActionResult<AdminItemDTO>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = createLoanSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid loan input.",
      };
    }

    const input = parsed.data;
    const offer = calculateLoanOffer(
      input.estimatedValue,
      input.days,
      input.planType
    );

    const db = getDb();
    const existingRows = await db
      .select({
        status: items.status,
        cashGiven: items.cashGiven,
        repaymentDue: items.repaymentDue,
        resalePrice: items.resalePrice,
      })
      .from(items);

    const metrics = calculateCapitalPoolMetrics(
      existingRows,
      getInitialPoolFromEnv()
    );

    if (offer.principal > metrics.availableCashToLend) {
      return {
        ok: false,
        error: `Insufficient capital pool balance. Requested ${formatLkr(
          offer.principal
        )}, but only ${formatLkr(metrics.availableCashToLend)} is available.`,
      };
    }

    const rawImages =
      input.images && input.images.length > 0
        ? input.images
        : input.imageData
          ? [input.imageData]
          : [];

    if (rawImages.length === 0) {
      return { ok: false, error: "At least 1 collateral photo is required." };
    }

    const storedUrls = await Promise.all(
      rawImages.map(async (img) =>
        img.startsWith("data:image/")
          ? (await uploadCollateralImageFromDataUrl(img)).url
          : img
      )
    );

    const now = new Date();
    const dueDate = new Date(now.getTime() + input.days * 86_400_000);

    const [inserted] = await db
      .insert(items)
      .values({
        status: "ACTIVE",
        itemName: input.itemName,
        conditionNotes: input.conditionNotes,
        imageData: storedUrls[0],
        galleryImages: storedUrls,
        estimatedValue: input.estimatedValue,
        planType: input.planType,
        days: input.days,
        dueDate,
        cashGiven: offer.principal,
        repaymentDue: offer.repaymentDue,
        resalePrice: null,
        customerName: input.customerName,
        studentId: input.studentId,
        whatsappNumber: input.whatsappNumber,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!inserted) {
      return { ok: false, error: "Failed to persist loan record." };
    }

    revalidatePath("/admin");
    revalidatePath("/");

    return { ok: true, data: serializeAdminItem(inserted) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to create loan.",
    };
  }
}

export async function markLoanRepaidAction(
  rawInput: unknown
): Promise<ActionResult<AdminItemDTO>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = itemIdSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item ID.",
      };
    }

    const db = getDb();
    const [updated] = await db
      .update(items)
      .set({
        status: "REPAID",
        updatedAt: new Date(),
      })
      .where(and(eq(items.id, parsed.data.itemId), eq(items.status, "ACTIVE")))
      .returning();

    if (!updated) {
      return {
        ok: false,
        error: "Active loan not found or already transitioned.",
      };
    }

    revalidatePath("/admin");
    revalidatePath("/");

    return { ok: true, data: serializeAdminItem(updated) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to mark loan repaid.",
    };
  }
}

export async function extendLoanAction(rawInput: unknown): Promise<
  ActionResult<{
    item: AdminItemDTO;
    summary: ExtensionSummary;
  }>
> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = extendLoanSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid extension request.",
      };
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(items)
      .where(and(eq(items.id, parsed.data.itemId), eq(items.status, "ACTIVE")));

    if (!existing) {
      return {
        ok: false,
        error: "Active loan not found or already closed.",
      };
    }

    const extension = calculateLoanExtension({
      planType: existing.planType,
      cashGiven: existing.cashGiven,
      currentDays: existing.days,
      currentDueDate: existing.dueDate,
      currentRepaymentDue: existing.repaymentDue,
      extraDays: parsed.data.extraDays,
    });

    const [updated] = await db
      .update(items)
      .set({
        days: extension.newTotalDays,
        dueDate: extension.newDueDate,
        repaymentDue: extension.newRepaymentDue,
        updatedAt: new Date(),
      })
      .where(and(eq(items.id, existing.id), eq(items.status, "ACTIVE")))
      .returning();

    if (!updated) {
      return {
        ok: false,
        error: "Loan state changed concurrently. Please refresh.",
      };
    }

    revalidatePath("/admin");

    return {
      ok: true,
      data: {
        item: serializeAdminItem(updated),
        summary: {
          previousDueDate: existing.dueDate.toISOString(),
          previousRepaymentDue: existing.repaymentDue,
          previousDays: existing.days,
          extraDays: parsed.data.extraDays,
          additionalFee: extension.additionalFee,
          newTotalDays: extension.newTotalDays,
          newDueDate: extension.newDueDate.toISOString(),
          newRepaymentDue: extension.newRepaymentDue,
        },
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to extend loan.",
    };
  }
}

export async function moveLoanToStoreAction(
  rawInput: unknown
): Promise<ActionResult<AdminItemDTO>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = moveToStoreSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid resale price.",
      };
    }

    const db = getDb();
    const [updated] = await db
      .update(items)
      .set({
        status: "FOR_SALE",
        resalePrice: parsed.data.resalePrice,
        updatedAt: new Date(),
      })
      .where(and(eq(items.id, parsed.data.itemId), eq(items.status, "ACTIVE")))
      .returning();

    if (!updated) {
      return {
        ok: false,
        error: "Active loan not found or already transitioned.",
      };
    }

    revalidatePath("/admin");
    revalidatePath("/");

    return { ok: true, data: serializeAdminItem(updated) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to move defaulted item to thrift store.",
    };
  }
}

export async function markItemSoldAction(
  rawInput: unknown
): Promise<ActionResult<AdminItemDTO>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = itemIdSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item ID.",
      };
    }

    const db = getDb();
    const [updated] = await db
      .update(items)
      .set({
        status: "SOLD",
        updatedAt: new Date(),
      })
      .where(
        and(eq(items.id, parsed.data.itemId), eq(items.status, "FOR_SALE"))
      )
      .returning();

    if (!updated) {
      return {
        ok: false,
        error: "Store item not found or already marked sold.",
      };
    }

    revalidatePath("/admin");
    revalidatePath("/");

    return { ok: true, data: serializeAdminItem(updated) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to mark item sold.",
    };
  }
}
