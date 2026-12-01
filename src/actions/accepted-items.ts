"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, isDatabaseConfigured } from "@/db";
import { serializeAcceptedItem, type AcceptedItemDTO } from "@/db/queries";
import { acceptedItems } from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { DEFAULT_ACCEPTED_ITEMS } from "@/lib/default-accepted-items";
import { uploadCollateralImageFromDataUrl } from "@/lib/object-store";
import {
  acceptedItemIdSchema,
  createAcceptedItemSchema,
  toggleAcceptedItemSchema,
  updateAcceptedItemSchema,
} from "@/lib/validation";
import type { ActionResult } from "./loans";

function ensureDbReady(): void {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "Database is not configured. Set DATABASE_URL before modifying the Price Guide."
    );
  }
}

async function resolveCatalogImageUrl(rawImageUrl: string): Promise<string> {
  if (rawImageUrl.startsWith("data:image/")) {
    const uploaded = await uploadCollateralImageFromDataUrl(rawImageUrl);
    return uploaded.url;
  }
  return rawImageUrl;
}

export async function createAcceptedItemAction(
  rawInput: unknown
): Promise<ActionResult<AcceptedItemDTO>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = createAcceptedItemSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item details.",
      };
    }

    const input = parsed.data;
    const imageUrl = await resolveCatalogImageUrl(input.imageUrl);
    const now = new Date();

    const db = getDb();
    const [inserted] = await db
      .insert(acceptedItems)
      .values({
        name: input.name,
        category: input.category,
        estimatedValue: input.estimatedValue,
        conditionNotes: input.conditionNotes,
        imageUrl,
        isActive: input.isActive,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!inserted) {
      return { ok: false, error: "Failed to save accepted item." };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true, data: serializeAcceptedItem(inserted) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to add accepted item.",
    };
  }
}

export async function updateAcceptedItemAction(
  rawInput: unknown
): Promise<ActionResult<AcceptedItemDTO>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = updateAcceptedItemSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid update details.",
      };
    }

    const input = parsed.data;
    const imageUrl = await resolveCatalogImageUrl(input.imageUrl);

    const db = getDb();
    const [updated] = await db
      .update(acceptedItems)
      .set({
        name: input.name,
        category: input.category,
        estimatedValue: input.estimatedValue,
        conditionNotes: input.conditionNotes,
        imageUrl,
        isActive: input.isActive,
        updatedAt: new Date(),
      })
      .where(eq(acceptedItems.id, input.id))
      .returning();

    if (!updated) {
      return { ok: false, error: "Price guide item not found." };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true, data: serializeAcceptedItem(updated) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update accepted item.",
    };
  }
}

export async function toggleAcceptedItemActiveAction(
  rawInput: unknown
): Promise<ActionResult<AcceptedItemDTO>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = toggleAcceptedItemSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid toggle request.",
      };
    }

    const db = getDb();
    const [updated] = await db
      .update(acceptedItems)
      .set({
        isActive: parsed.data.isActive,
        updatedAt: new Date(),
      })
      .where(eq(acceptedItems.id, parsed.data.id))
      .returning();

    if (!updated) {
      return { ok: false, error: "Price guide item not found." };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true, data: serializeAcceptedItem(updated) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to update item status.",
    };
  }
}

export async function deleteAcceptedItemAction(
  rawInput: unknown
): Promise<ActionResult<number>> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const parsed = acceptedItemIdSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid item ID.",
      };
    }

    const db = getDb();
    const [deleted] = await db
      .delete(acceptedItems)
      .where(eq(acceptedItems.id, parsed.data.id))
      .returning({ id: acceptedItems.id });

    if (!deleted) {
      return { ok: false, error: "Price guide item not found." };
    }

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true, data: deleted.id };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Failed to delete accepted item.",
    };
  }
}

export async function seedDefaultAcceptedItemsAction(): Promise<
  ActionResult<number>
> {
  try {
    await requireAdminSession();
    ensureDbReady();

    const db = getDb();
    const existing = await db
      .select({ id: acceptedItems.id })
      .from(acceptedItems)
      .limit(1);

    if (existing.length > 0) {
      return {
        ok: false,
        error: "Price guide already contains items.",
      };
    }

    const now = new Date();
    const inserted = await db
      .insert(acceptedItems)
      .values(
        DEFAULT_ACCEPTED_ITEMS.map((item) => ({
          ...item,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        }))
      )
      .returning({ id: acceptedItems.id });

    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true, data: inserted.length };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to seed default price guide.",
    };
  }
}
