export interface PublicSiteConfig {
  brandName: string;
  universityName: string;
  universityShortName: string;
  handoffLocation: string;
  supportHours: string;
  adminWhatsapp: string;
  contactEmail: string;
  initialPoolLkr: number;
  minAssetValueLkr: number;
  minLoanDays: number;
  maxLoanDays: number;
  minFeeLkr: number;
  planALtv: number;
  planARateTier1: number;
  planARateTier2: number;
  planARateTier3: number;
  planBBaseLtv: number;
  planBMinLtv: number;
  planBLtvDecay: number;
  planBDailyRate: number;
  resaleDiscountRatio: number;
  sampleAssetValueLkr: number;
  sampleDays: number;
  valuePresets: number[];
}

function parseEnvInt(
  raw: string | undefined,
  fallback: number,
  min = 1
): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < min) {
    return fallback;
  }
  return parsed;
}

function parseEnvFloat(
  raw: string | undefined,
  fallback: number,
  min = 0,
  max = 1
): number {
  if (!raw) {
    return fallback;
  }
  const parsed = Number.parseFloat(raw.trim());
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

function parseEnvPresets(
  raw: string | undefined,
  fallback: number[],
  minValue: number
): number[] {
  if (!raw) {
    return fallback;
  }
  const parsed = raw
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((n) => Number.isFinite(n) && n >= minValue);
  return parsed.length > 0 ? parsed : fallback;
}

export function getPublicSiteConfig(): PublicSiteConfig {
  const brandName =
    process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "CashDrop";
  const universityName =
    process.env.NEXT_PUBLIC_UNIVERSITY_NAME?.trim() ||
    "University of Moratuwa";
  const universityShortName =
    process.env.NEXT_PUBLIC_UNIVERSITY_SHORT_NAME?.trim() || "UoM";
  const handoffLocation =
    process.env.NEXT_PUBLIC_HANDOFF_LOCATION?.trim() ||
    "University of Moratuwa (Katubedda)";
  const supportHours =
    process.env.NEXT_PUBLIC_SUPPORT_HOURS?.trim() ||
    "Mon–Sun, 8:00 AM – 9:00 PM";
  const rawWhatsapp =
    process.env.NEXT_PUBLIC_ADMIN_WHATSAPP?.trim() ||
    process.env.ADMIN_WHATSAPP?.trim() ||
    "";
  const adminWhatsapp = normalizeWhatsAppPhone(rawWhatsapp);
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";
  const minAssetValueLkr = parseEnvInt(
    process.env.NEXT_PUBLIC_MIN_ASSET_VALUE_LKR,
    2000,
    100
  );

  return {
    brandName,
    universityName,
    universityShortName,
    handoffLocation,
    supportHours,
    adminWhatsapp,
    contactEmail,
    initialPoolLkr: parseEnvInt(
      process.env.NEXT_PUBLIC_INITIAL_POOL_LKR,
      20000,
      minAssetValueLkr
    ),
    minAssetValueLkr,
    minLoanDays: parseEnvInt(process.env.NEXT_PUBLIC_MIN_LOAN_DAYS, 1, 1),
    maxLoanDays: parseEnvInt(process.env.NEXT_PUBLIC_MAX_LOAN_DAYS, 30, 1),
    minFeeLkr: parseEnvInt(process.env.NEXT_PUBLIC_MIN_FEE_LKR, 100, 0),
    planALtv: parseEnvFloat(process.env.NEXT_PUBLIC_PLAN_A_LTV, 0.55, 0.1, 0.95),
    planARateTier1: parseEnvFloat(
      process.env.NEXT_PUBLIC_PLAN_A_RATE_TIER1,
      0.01,
      0.001,
      0.2
    ),
    planARateTier2: parseEnvFloat(
      process.env.NEXT_PUBLIC_PLAN_A_RATE_TIER2,
      0.012,
      0.001,
      0.2
    ),
    planARateTier3: parseEnvFloat(
      process.env.NEXT_PUBLIC_PLAN_A_RATE_TIER3,
      0.015,
      0.001,
      0.2
    ),
    planBBaseLtv: parseEnvFloat(
      process.env.NEXT_PUBLIC_PLAN_B_BASE_LTV,
      0.6,
      0.1,
      0.95
    ),
    planBMinLtv: parseEnvFloat(
      process.env.NEXT_PUBLIC_PLAN_B_MIN_LTV,
      0.4,
      0.1,
      0.95
    ),
    planBLtvDecay: parseEnvFloat(
      process.env.NEXT_PUBLIC_PLAN_B_LTV_DECAY,
      0.005,
      0,
      0.1
    ),
    planBDailyRate: parseEnvFloat(
      process.env.NEXT_PUBLIC_PLAN_B_DAILY_RATE,
      0.01,
      0.001,
      0.2
    ),
    resaleDiscountRatio: parseEnvFloat(
      process.env.NEXT_PUBLIC_RESALE_DISCOUNT_RATIO,
      0.75,
      0.1,
      1
    ),
    sampleAssetValueLkr: parseEnvInt(
      process.env.NEXT_PUBLIC_SAMPLE_ASSET_VALUE_LKR,
      12000,
      minAssetValueLkr
    ),
    sampleDays: parseEnvInt(process.env.NEXT_PUBLIC_SAMPLE_DAYS, 10, 1),
    valuePresets: parseEnvPresets(
      process.env.NEXT_PUBLIC_VALUE_PRESETS_LKR,
      [3000, 5000, 10000, 18000],
      minAssetValueLkr
    ),
  };
}

/**
 * Normalizes Sri Lankan & international phone strings to WhatsApp wa.me digits (E.164 without '+').
 * Examples:
 *  - "0742959366" -> "94742959366"
 *  - "742959366" -> "94742959366"
 *  - "+94 074 295 9366" -> "94742959366"
 *  - "0094742959366" -> "94742959366"
 */
export function normalizeWhatsAppPhone(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, "");
  if (!digits) {
    return "";
  }
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  if (/^9407\d{8}$/.test(digits)) {
    return `94${digits.slice(3)}`;
  }
  if (/^07\d{8}$/.test(digits)) {
    return `94${digits.slice(1)}`;
  }
  if (/^7\d{8}$/.test(digits)) {
    return `94${digits}`;
  }
  return digits;
}

export function formatPhoneDisplay(rawPhone: string): string {
  const digits = normalizeWhatsAppPhone(rawPhone);
  if (!digits) {
    return "Not configured";
  }
  if (/^947\d{8}$/.test(digits)) {
    return `+94 ${digits.slice(2, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}
