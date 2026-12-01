import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/**
 * Cross-driver PostgreSQL BYTEA column supporting both node-postgres (Buffer)
 * and Neon HTTP (hex string prefixed with \x or raw Buffer).
 */
const bytea = customType<{ data: Buffer; driverData: Buffer | string }>({
  dataType() {
    return "bytea";
  },
  toDriver(value: Buffer): Buffer {
    return value;
  },
  fromDriver(value: Buffer | string): Buffer {
    if (Buffer.isBuffer(value)) {
      return value;
    }
    if (typeof value === "string" && value.startsWith("\\x")) {
      return Buffer.from(value.slice(2), "hex");
    }
    return Buffer.from(value, "base64");
  },
});

export const itemStatusEnum = pgEnum("item_status", [
  "ACTIVE",
  "REPAID",
  "FOR_SALE",
  "SOLD",
]);

export const planTypeEnum = pgEnum("plan_type", ["PLAN_A", "PLAN_B"]);

export const items = pgTable(
  "items",
  {
    id: serial("id").primaryKey(),
    status: itemStatusEnum("status").notNull().default("ACTIVE"),
    itemName: text("item_name").notNull(),
    conditionNotes: text("condition_notes").notNull(),
    imageData: text("image_data").notNull(),
    galleryImages: text("gallery_images")
      .array()
      .notNull()
      .default(sql`ARRAY[]::text[]`),
    estimatedValue: integer("estimated_value").notNull(),
    planType: planTypeEnum("plan_type").notNull(),
    days: integer("days").notNull(),
    dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
    cashGiven: integer("cash_given").notNull(),
    repaymentDue: integer("repayment_due").notNull(),
    resalePrice: integer("resale_price"),
    customerName: text("customer_name").notNull(),
    studentId: text("student_id").notNull(),
    whatsappNumber: text("whatsapp_number").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("items_status_idx").on(table.status),
    index("items_due_date_idx").on(table.dueDate),
    index("items_status_due_date_idx").on(table.status, table.dueDate),
  ]
);

/**
 * PostgreSQL-backed binary object store for local development & zero-dependency deploys.
 * Production deployments can switch OBJECT_STORE_PROVIDER=s3 to use Neon Object Storage.
 */
export const storedObjects = pgTable("stored_objects", {
  key: text("key").primaryKey(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  data: bytea("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const acceptedItems = pgTable(
  "accepted_items",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    estimatedValue: integer("estimated_value").notNull(),
    conditionNotes: text("condition_notes").notNull(),
    imageUrl: text("image_url")
      .notNull()
      .default("/images/default-item.svg"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("accepted_items_active_idx").on(table.isActive),
    index("accepted_items_category_idx").on(table.category),
  ]
);

export type ItemRecord = typeof items.$inferSelect;
export type NewItemRecord = typeof items.$inferInsert;
export type ItemStatus = (typeof itemStatusEnum.enumValues)[number];
export type PlanType = (typeof planTypeEnum.enumValues)[number];
export type StoredObjectRecord = typeof storedObjects.$inferSelect;
export type NewStoredObjectRecord = typeof storedObjects.$inferInsert;
export type AcceptedItemRecord = typeof acceptedItems.$inferSelect;
export type NewAcceptedItemRecord = typeof acceptedItems.$inferInsert;
