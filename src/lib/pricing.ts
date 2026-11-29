export type LoanPlanType = "PLAN_A" | "PLAN_B";
export type LoanItemStatus = "ACTIVE" | "REPAID" | "FOR_SALE" | "SOLD";

export const MIN_ASSET_VALUE_LKR = 500;
export const MIN_LOAN_DAYS = 1;
export const MAX_LOAN_DAYS = 30;
export const MIN_FEE_LKR = 80;
export const DEFAULT_INITIAL_POOL_LKR = 20000;
export const DEFAULT_RESALE_DISCOUNT_RATIO = 0.75;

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
  if (!Number.isFinite(estimatedValue) || estimatedValue < MIN_ASSET_VALUE_LKR) {
    throw new RangeError(
      `Estimated asset value must be at least LKR ${MIN_ASSET_VALUE_LKR}.`
    );
  }
  if (
    !Number.isInteger(days) ||
    days < MIN_LOAN_DAYS ||
    days > MAX_LOAN_DAYS
  ) {
    throw new RangeError(
      `Loan duration must be an integer between ${MIN_LOAN_DAYS} and ${MAX_LOAN_DAYS} days.`
    );
  }
}

export function getPlanADailyRate(days: number): number {
  if (days <= 7) {
    return 0.01;
  }
  if (days <= 14) {
    return 0.012;
  }
  return 0.015;
}

export function getPlanBAdjustedLtv(days: number): number {
  return Math.max(0.4, Number((0.6 - 0.005 * days).toFixed(6)));
}

export function calculatePlanA(
  estimatedValue: number,
  days: number
): LoanOffer {
  assertValidLoanInputs(estimatedValue, days);
  const ltvRatio = 0.55;
  const principal = Math.round(estimatedValue * ltvRatio);
  const dailyRate = getPlanADailyRate(days);
  const fee = Math.max(MIN_FEE_LKR, Math.round(principal * dailyRate * days));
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
  assertValidLoanInputs(estimatedValue, days);
  const ltvRatio = getPlanBAdjustedLtv(days);
  const principal = Math.round(estimatedValue * ltvRatio);
  const dailyRate = 0.01;
  const fee = Math.max(MIN_FEE_LKR, Math.round(principal * dailyRate * days));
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
  if (!Number.isInteger(input.extraDays) || input.extraDays < 1 || input.extraDays > 30) {
    throw new RangeError("Extra days must be an integer between 1 and 30.");
  }
  if (!Number.isInteger(input.currentDays) || input.currentDays < 1) {
    throw new RangeError("Current loan days must be a positive integer.");
  }
  if (!Number.isFinite(input.cashGiven) || input.cashGiven <= 0) {
    throw new RangeError("Cash given must be positive.");
  }

  const newTotalDays = input.currentDays + input.extraDays;
  const dailyRate =
    input.planType === "PLAN_A" ? getPlanADailyRate(newTotalDays) : 0.01;
  const newTotalFee = Math.max(
    MIN_FEE_LKR,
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
  if (!Number.isFinite(estimatedValue) || estimatedValue <= 0) {
    return 0;
  }
  return Math.round(estimatedValue * DEFAULT_RESALE_DISCOUNT_RATIO);
}

export function calculateCapitalPoolMetrics(
  records: readonly PoolCalculationItem[],
  initialPool: number = DEFAULT_INITIAL_POOL_LKR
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
  const sanitizedPhone = phone.replace(/\D/g, "");
  return `https://wa.me/${sanitizedPhone}?text=${encodeURIComponent(text)}`;
}

export function getInitialPoolFromEnv(): number {
  const raw = process.env.NEXT_PUBLIC_INITIAL_POOL_LKR;
  if (!raw) {
    return DEFAULT_INITIAL_POOL_LKR;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_INITIAL_POOL_LKR;
  }
  return parsed;
}
