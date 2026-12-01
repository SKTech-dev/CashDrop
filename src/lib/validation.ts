import { z } from "zod";
import {
  MAX_LOAN_DAYS,
  MIN_ASSET_VALUE_LKR,
  MIN_LOAN_DAYS,
} from "./pricing";

export const MAX_IMAGE_DATA_LENGTH = 450_000;
export const MAX_LOAN_IMAGES = 4;

const DATA_IMAGE_REGEX =
  /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const OBJECT_STORE_URL_REGEX =
  /^\/api\/objects\/[a-f0-9-]{36}\.(jpg|png|webp)$/;
const HTTPS_IMAGE_REGEX = /^https:\/\/[^\s/$.?#].[^\s]*$/i;
const SL_WHATSAPP_REGEX = /^947\d{8}$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9/_-]+$/;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
});

export const imageDataSchema = z
  .string()
  .trim()
  .min(1, "Item photo is required.")
  .refine(
    (val) => {
      if (val.toLowerCase().includes("svg+xml") || val.toLowerCase().startsWith("javascript:")) {
        return false;
      }
      if (DATA_IMAGE_REGEX.test(val)) {
        return val.length <= MAX_IMAGE_DATA_LENGTH;
      }
      if (OBJECT_STORE_URL_REGEX.test(val)) {
        return true;
      }
      if (HTTPS_IMAGE_REGEX.test(val)) {
        return val.length <= 2048;
      }
      return false;
    },
    {
      message:
        "Image must be a compressed JPEG/PNG/WebP upload (under 300KB) or a valid HTTPS URL.",
    }
  );

export const createLoanSchema = z
  .object({
    estimatedValue: z.coerce
      .number()
      .int("Estimated value must be a whole LKR amount.")
      .min(
        MIN_ASSET_VALUE_LKR,
        `Estimated value must be at least LKR ${MIN_ASSET_VALUE_LKR}.`
      )
      .max(1_000_000, "Estimated value exceeds single-item limit."),
    days: z.coerce
      .number()
      .int("Days must be a whole number.")
      .min(MIN_LOAN_DAYS, `Minimum duration is ${MIN_LOAN_DAYS} day.`)
      .max(MAX_LOAN_DAYS, `Maximum duration is ${MAX_LOAN_DAYS} days.`),
    planType: z.enum(["PLAN_A", "PLAN_B"], {
      message: "Select either PLAN_A or PLAN_B.",
    }),
    itemName: z
      .string()
      .trim()
      .min(2, "Item name must be at least 2 characters.")
      .max(120, "Item name cannot exceed 120 characters."),
    conditionNotes: z
      .string()
      .trim()
      .min(3, "Include condition notes or serial number.")
      .max(600, "Condition notes cannot exceed 600 characters."),
    imageData: imageDataSchema.optional(),
    images: z
      .array(imageDataSchema)
      .min(1, "Upload at least 1 item photo.")
      .max(MAX_LOAN_IMAGES, `Maximum ${MAX_LOAN_IMAGES} photos allowed per item.`)
      .optional(),
    customerName: z
      .string()
      .trim()
      .min(2, "Borrower full name is required.")
      .max(120, "Borrower name cannot exceed 120 characters."),
    studentId: z
      .string()
      .trim()
      .min(3, "University Student ID must be at least 3 characters.")
      .max(40, "Student ID cannot exceed 40 characters.")
      .regex(
        STUDENT_ID_REGEX,
        "Student ID may only contain letters, numbers, '/', '-', and '_'."
      ),
    whatsappNumber: z
      .string()
      .trim()
      .regex(
        SL_WHATSAPP_REGEX,
        "WhatsApp number must match 947XXXXXXXX (11 digits)."
      ),
  })
  .refine((data) => Boolean((data.images && data.images.length > 0) || data.imageData), {
    message: "Upload at least 1 item photo.",
    path: ["images"],
  });

export const itemIdSchema = z.object({
  itemId: z.coerce.number().int().positive("Invalid item ID."),
});

export const extendLoanSchema = z.object({
  itemId: z.coerce.number().int().positive("Invalid item ID."),
  extraDays: z.coerce
    .number()
    .int("Extra days must be a whole number.")
    .min(1, "Extend by at least 1 day.")
    .max(30, "Maximum single extension is 30 days."),
});

export const moveToStoreSchema = z.object({
  itemId: z.coerce.number().int().positive("Invalid item ID."),
  resalePrice: z.coerce
    .number()
    .int("Resale price must be a whole LKR amount.")
    .min(100, "Resale price must be at least LKR 100.")
    .max(2_000_000, "Resale price is unreasonably high."),
});

export const catalogImageSchema = z
  .string()
  .trim()
  .min(1, "Item image is required.")
  .refine(
    (val) => {
      if (val === "/images/default-item.svg") {
        return true;
      }
      if (
        val.toLowerCase().includes("svg+xml") ||
        val.toLowerCase().startsWith("javascript:")
      ) {
        return false;
      }
      if (DATA_IMAGE_REGEX.test(val)) {
        return val.length <= MAX_IMAGE_DATA_LENGTH;
      }
      if (OBJECT_STORE_URL_REGEX.test(val)) {
        return true;
      }
      if (HTTPS_IMAGE_REGEX.test(val)) {
        return val.length <= 2048;
      }
      return false;
    },
    {
      message:
        "Image must be the default placeholder, a compressed JPEG/PNG/WebP upload, or an HTTPS URL.",
    }
  );

export const createAcceptedItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Item name must be at least 2 characters.")
    .max(120, "Item name cannot exceed 120 characters."),
  category: z
    .string()
    .trim()
    .min(2, "Category is required.")
    .max(50, "Category cannot exceed 50 characters."),
  estimatedValue: z.coerce
    .number()
    .int("Estimated value must be a whole LKR amount.")
    .min(
      MIN_ASSET_VALUE_LKR,
      `Estimated value must be at least LKR ${MIN_ASSET_VALUE_LKR}.`
    )
    .max(1_000_000, "Estimated value exceeds single-item limit."),
  conditionNotes: z
    .string()
    .trim()
    .min(3, "Include brief condition requirements.")
    .max(300, "Condition notes cannot exceed 300 characters."),
  imageUrl: catalogImageSchema.optional().default("/images/default-item.svg"),
  isActive: z.boolean().optional().default(true),
});

export const updateAcceptedItemSchema = createAcceptedItemSchema.extend({
  id: z.coerce.number().int().positive("Invalid catalog item ID."),
});

export const acceptedItemIdSchema = z.object({
  id: z.coerce.number().int().positive("Invalid catalog item ID."),
});

export const toggleAcceptedItemSchema = z.object({
  id: z.coerce.number().int().positive("Invalid catalog item ID."),
  isActive: z.boolean(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateLoanInput = z.infer<typeof createLoanSchema>;
export type ExtendLoanInput = z.infer<typeof extendLoanSchema>;
export type MoveToStoreInput = z.infer<typeof moveToStoreSchema>;
export type CreateAcceptedItemInput = z.infer<typeof createAcceptedItemSchema>;
export type UpdateAcceptedItemInput = z.infer<typeof updateAcceptedItemSchema>;
