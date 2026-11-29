import "server-only";

import { asc, desc, eq } from "drizzle-orm";
import { requireAdminSession } from "@/lib/auth";
import {
  calculateCapitalPoolMetrics,
  formatLoanId,
  getInitialPoolFromEnv,
  type CapitalPoolMetrics,
  type LoanItemStatus,
  type LoanPlanType,
} from "@/lib/pricing";
import { getDb, isDatabaseConfigured } from "./index";
import { items } from "./schema";

export interface PublicStoreItem {
  id: number;
  loanCode: string;
  itemName: string;
  conditionNotes: string;
  imageData: string;
  images: string[];
  resalePrice: number;
}

export interface AdminItemDTO {
  id: number;
  loanCode: string;
  status: LoanItemStatus;
  itemName: string;
  conditionNotes: string;
  imageData: string;
  images: string[];
  estimatedValue: number;
  planType: LoanPlanType;
  days: number;
  dueDate: string;
  cashGiven: number;
  repaymentDue: number;
  resalePrice: number | null;
  customerName: string;
  studentId: string;
  whatsappNumber: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDashboardData {
  dbConfigured: boolean;
  metrics: CapitalPoolMetrics;
  activeLoans: AdminItemDTO[];
  forSaleItems: AdminItemDTO[];
  historyItems: AdminItemDTO[];
}

export function serializeAdminItem(
  row: typeof items.$inferSelect
): AdminItemDTO {
  const images =
    row.galleryImages && row.galleryImages.length > 0
      ? row.galleryImages
      : [row.imageData];
  return {
    id: row.id,
    loanCode: formatLoanId(row.id),
    status: row.status,
    itemName: row.itemName,
    conditionNotes: row.conditionNotes,
    imageData: row.imageData,
    images,
    estimatedValue: row.estimatedValue,
    planType: row.planType,
    days: row.days,
    dueDate: row.dueDate.toISOString(),
    cashGiven: row.cashGiven,
    repaymentDue: row.repaymentDue,
    resalePrice: row.resalePrice,
    customerName: row.customerName,
    studentId: row.studentId,
    whatsappNumber: row.whatsappNumber,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Strictly projects ONLY public storefront columns.
 * Never selects customerName, studentId, whatsappNumber, cashGiven, or repaymentDue.
 */
export async function getPublicForSaleItems(): Promise<{
  items: PublicStoreItem[];
  dbConfigured: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return { items: [], dbConfigured: false };
  }

  try {
    const db = getDb();
    const rows = await db
      .select({
        id: items.id,
        itemName: items.itemName,
        conditionNotes: items.conditionNotes,
        imageData: items.imageData,
        galleryImages: items.galleryImages,
        resalePrice: items.resalePrice,
      })
      .from(items)
      .where(eq(items.status, "FOR_SALE"))
      .orderBy(desc(items.updatedAt));

    return {
      dbConfigured: true,
      items: rows
        .filter((row) => row.resalePrice !== null && row.resalePrice > 0)
        .map((row) => {
          const images =
            row.galleryImages && row.galleryImages.length > 0
              ? row.galleryImages
              : [row.imageData];
          return {
            id: row.id,
            loanCode: formatLoanId(row.id),
            itemName: row.itemName,
            conditionNotes: row.conditionNotes,
            imageData: row.imageData,
            images,
            resalePrice: row.resalePrice ?? 0,
          };
        }),
    };
  } catch (err) {
    console.error("Failed to load public thrift items:", err);
    return { items: [], dbConfigured: false };
  }
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  await requireAdminSession();

  const initialPool = getInitialPoolFromEnv();

  if (!isDatabaseConfigured()) {
    return {
      dbConfigured: false,
      metrics: calculateCapitalPoolMetrics([], initialPool),
      activeLoans: [],
      forSaleItems: [],
      historyItems: [],
    };
  }

  const db = getDb();
  const allRows = await db
    .select()
    .from(items)
    .orderBy(asc(items.dueDate), desc(items.updatedAt));

  const metrics = calculateCapitalPoolMetrics(
    allRows.map((row) => ({
      status: row.status,
      cashGiven: row.cashGiven,
      repaymentDue: row.repaymentDue,
      resalePrice: row.resalePrice,
    })),
    initialPool
  );

  const activeLoans = allRows
    .filter((row) => row.status === "ACTIVE")
    .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())
    .map(serializeAdminItem);

  const forSaleItems = allRows
    .filter((row) => row.status === "FOR_SALE")
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .map(serializeAdminItem);

  const historyItems = allRows
    .filter((row) => row.status === "REPAID" || row.status === "SOLD")
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .map(serializeAdminItem);

  return {
    dbConfigured: true,
    metrics,
    activeLoans,
    forSaleItems,
    historyItems,
  };
}
