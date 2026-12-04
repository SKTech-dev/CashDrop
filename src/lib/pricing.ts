import { getPublicSiteConfig, normalizeWhatsAppPhone } from "./config";

export type LoanPlanType = "PLAN_A" | "PLAN_B";
export type LoanItemStatus = "ACTIVE" | "REPAID" | "FOR_SALE" | "SOLD";

const _initialCfg = getPublicSiteConfig();

export const MIN_ASSET_VALUE_LKR = _initialCfg.minAssetValueLkr;
export const MIN_LOAN_DAYS = _initialCfg.minLoanDays;
export const MAX_LOAN_DAYS = _initialCfg.maxLoanDays;
export const MIN_FEE_LKR = _initialCfg.minFeeLkr;
export const DEFAULT_INITIAL_POOL_LKR = _initialCfg.initialPoolLkr;
export const DEFAULT_RESALE_DISCOUNT_RATIO = _initialCfg.resaleDiscountRatio;

const MS_PER_DAY = 86_400_000;

export interface LoanOffer {
  planType: LoanPlanType;
  estimatedValue: number;
  days: number;
  ltvRatio: number;
  dailyRate: number;
  principal: number;
  fee: number;
  repaymentDue: number;
}

export interface LoanExtensionInput {
  planType: LoanPlanType;
  cashGiven: number;
  currentDays: number;
  currentDueDate: Date;
  currentRepaymentDue: number;
  extraDays: number;
}

export interface LoanExtensionResult {
  newTotalDays: number;
  dailyRate: number;
  newTotalFee: number;
  newRepaymentDue: number;
  additionalFee: number;
  newDueDate: Date;
}

export interface PoolCalculationItem {
  status: LoanItemStatus;
  cashGiven: number;
  repaymentDue: number;
  resalePrice: number | null;
}

export interface CapitalPoolMetrics {
  initialPool: number;
  cashLockedActive: number;
  cashTiedForSale: number;
  realizedNetProfit: number;
  availableCashToLend: number;
  activeCount: number;
  forSaleCount: number;
  repaidCount: number;
  soldCount: number;
}

export function assertValidLoanInputs(
  estimatedValue: number,
  days: number
): void {
  const cfg = getPublicSiteConfig();
  if (!Number.isFinite(estimatedValue) || estimatedValue < cfg.minAssetValueLkr) {
    throw new RangeError(
      `Estimated asset value must be at least LKR ${cfg.minAssetValueLkr}.`
    );
  }
  if (
    !Number.isInteger(days) ||
    days < cfg.minLoanDays ||
    days > cfg.maxLoanDays
  ) {
    throw new RangeError(
      `Loan duration must be an integer between ${cfg.minLoanDays} and ${cfg.maxLoanDays} days.`
    );
  }
}

export function getPlanADailyRate(days: number): number {
  const cfg = getPublicSiteConfig();
  if (days <= 7) {
    return cfg.planARateTier1;
  }
  if (days <= 14) {
    return cfg.planARateTier2;
  }
  return cfg.planARateTier3;
}

export function getPlanBAdjustedLtv(days: number): number {
  const cfg = getPublicSiteConfig();
  return Math.max(
    cfg.planBMinLtv,
    Number((cfg.planBBaseLtv - cfg.planBLtvDecay * days).toFixed(6))
  );
}

export function calculatePlanA(
  estimatedValue: number,
  days: number
): LoanOffer {
  const cfg = getPublicSiteConfig();
  assertValidLoanInputs(estimatedValue, days);
  const ltvRatio = cfg.planALtv;
  const principal = Math.round(estimatedValue * ltvRatio);
  const dailyRate = getPlanADailyRate(days);
  const fee = Math.max(cfg.minFeeLkr, Math.round(principal * dailyRate * days));
  const repaymentDue = principal + fee;

  return {
    planType: "PLAN_A",
    estimatedValue,
    days,
    ltvRatio,
    dailyRate,
    principal,
    fee,
    repaymentDue,
  };
}

export function calculatePlanB(
  estimatedValue: number,
  days: number
): LoanOffer {
  const cfg = getPublicSiteConfig();
  assertValidLoanInputs(estimatedValue, days);
  const ltvRatio = getPlanBAdjustedLtv(days);
  const principal = Math.round(estimatedValue * ltvRatio);
  const dailyRate = cfg.planBDailyRate;
  const fee = Math.max(cfg.minFeeLkr, Math.round(principal * dailyRate * days));
  const repaymentDue = principal + fee;

  return {
    planType: "PLAN_B",
    estimatedValue,
    days,
    ltvRatio,
    dailyRate,
    principal,
    fee,
    repaymentDue,
  };
}

export function calculateLoanOffer(
  estimatedValue: number,
  days: number,
  planType: LoanPlanType
): LoanOffer {
  return planType === "PLAN_A"
    ? calculatePlanA(estimatedValue, days)
    : calculatePlanB(estimatedValue, days);
}

export function calculateLoanExtension(
  input: LoanExtensionInput
): LoanExtensionResult {
  const cfg = getPublicSiteConfig();
  if (
    !Number.isInteger(input.extraDays) ||
    input.extraDays < 1 ||
    input.extraDays > cfg.maxLoanDays
  ) {
    throw new RangeError(
      `Extra days must be an integer between 1 and ${cfg.maxLoanDays}.`
    );
  }
  if (!Number.isInteger(input.currentDays) || input.currentDays < 1) {
    throw new RangeError("Current loan days must be a positive integer.");
  }
  if (!Number.isFinite(input.cashGiven) || input.cashGiven <= 0) {
    throw new RangeError("Cash given must be positive.");
  }

  const newTotalDays = input.currentDays + input.extraDays;
  const dailyRate =
    input.planType === "PLAN_A"
      ? getPlanADailyRate(newTotalDays)
      : cfg.planBDailyRate;
  const newTotalFee = Math.max(
    cfg.minFeeLkr,
    Math.round(input.cashGiven * dailyRate * newTotalDays)
  );
  const newRepaymentDue = Math.max(
    input.currentRepaymentDue,
    input.cashGiven + newTotalFee
  );
  const additionalFee = newRepaymentDue - input.currentRepaymentDue;
  const newDueDate = new Date(
    input.currentDueDate.getTime() + input.extraDays * MS_PER_DAY
  );

  return {
    newTotalDays,
    dailyRate,
    newTotalFee,
    newRepaymentDue,
    additionalFee,
    newDueDate,
  };
}

export function calculateSuggestedResalePrice(estimatedValue: number): number {
  const cfg = getPublicSiteConfig();
  if (!Number.isFinite(estimatedValue) || estimatedValue <= 0) {
    return 0;
  }
  return Math.round(estimatedValue * cfg.resaleDiscountRatio);
}

export function calculateCapitalPoolMetrics(
  records: readonly PoolCalculationItem[],
  initialPool: number = getInitialPoolFromEnv()
): CapitalPoolMetrics {
  let cashLockedActive = 0;
  let cashTiedForSale = 0;
  let realizedNetProfit = 0;
  let activeCount = 0;
  let forSaleCount = 0;
  let repaidCount = 0;
  let soldCount = 0;

  for (const item of records) {
    switch (item.status) {
      case "ACTIVE":
        cashLockedActive += item.cashGiven;
        activeCount += 1;
        break;
      case "FOR_SALE":
        cashTiedForSale += item.cashGiven;
        forSaleCount += 1;
        break;
      case "REPAID":
        realizedNetProfit += item.repaymentDue - item.cashGiven;
        repaidCount += 1;
        break;
      case "SOLD":
        realizedNetProfit += (item.resalePrice ?? 0) - item.cashGiven;
        soldCount += 1;
        break;
    }
  }

  const availableCashToLend =
    initialPool - cashLockedActive - cashTiedForSale + realizedNetProfit;

  return {
    initialPool,
    cashLockedActive,
    cashTiedForSale,
    realizedNetProfit,
    availableCashToLend,
    activeCount,
    forSaleCount,
    repaidCount,
    soldCount,
  };
}

export function formatLoanId(id: number): string {
  return `LN-${1000 + id}`;
}

export function formatLkr(amount: number): string {
  const absFormatted = Math.abs(Math.round(amount)).toLocaleString("en-US");
  return amount < 0 ? `-LKR ${absFormatted}` : `LKR ${absFormatted}`;
}

export function buildWhatsAppUrl(phone: string, text: string): string {
  const sanitizedPhone = normalizeWhatsAppPhone(phone);
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(text)}`;
}

export function getInitialPoolFromEnv(): number {
  return getPublicSiteConfig().initialPoolLkr;
}
