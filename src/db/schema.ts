import {
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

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

export type ItemRecord = typeof items.$inferSelect;
export type NewItemRecord = typeof items.$inferInsert;
export type ItemStatus = (typeof itemStatusEnum.enumValues)[number];
export type PlanType = (typeof planTypeEnum.enumValues)[number];
