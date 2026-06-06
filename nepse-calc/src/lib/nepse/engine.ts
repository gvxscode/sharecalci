/**
 * NEPSE charge engine.
 *
 * All money math uses integer paisa internally (1 NPR = 100 paisa) to avoid
 * floating-point drift, then rounds to 2 dp on output. This matches how
 * settlement values are computed.
 */

import { ChargeConfig, DEFAULT_CONFIG, CommissionSlab } from "./config";

export type InvestorType = "individual" | "institutional";

const toPaisa = (npr: number): number => Math.round(npr * 100);
const toNpr = (paisa: number): number => Math.round(paisa) / 100;

/** Resolve the broker commission slab rate for a transaction amount (NPR). */
export function resolveCommissionRate(
  amount: number,
  slabs: CommissionSlab[]
): number {
  for (const slab of slabs) {
    if (slab.upTo === null || amount <= slab.upTo) return slab.rate;
  }
  return slabs[slabs.length - 1].rate;
}

/** Broker commission in NPR, honoring slab and minimum. */
export function brokerCommission(
  transactionAmount: number,
  cfg: ChargeConfig = DEFAULT_CONFIG
): number {
  const rate = resolveCommissionRate(transactionAmount, cfg.equityCommissionSlabs);
  const raw = toPaisa(transactionAmount) * rate;
  return toNpr(Math.max(raw, toPaisa(cfg.minCommission)));
}

export interface BuyResult {
  shares: number;
  buyPrice: number;
  transactionAmount: number; // shares * price
  brokerCommission: number;
  sebonFee: number;
  dpCharge: number;
  totalCharges: number;
  totalCost: number; // transaction + all charges
  costPerShare: number; // total cost / shares (true breakeven before sell charges)
}

export function calculateBuy(
  shares: number,
  buyPrice: number,
  cfg: ChargeConfig = DEFAULT_CONFIG
): BuyResult {
  if (shares <= 0 || buyPrice <= 0) {
    throw new Error("Shares and buy price must be positive.");
  }
  const transactionAmount = toNpr(toPaisa(buyPrice) * shares);
  const commission = brokerCommission(transactionAmount, cfg);
  const sebonFee = toNpr(toPaisa(transactionAmount) * cfg.sebonFeeRate);
  const dpCharge = cfg.dpCharge;
  const totalCharges = toNpr(toPaisa(commission) + toPaisa(sebonFee) + toPaisa(dpCharge));
  const totalCost = toNpr(toPaisa(transactionAmount) + toPaisa(totalCharges));
  return {
    shares,
    buyPrice,
    transactionAmount,
    brokerCommission: commission,
    sebonFee,
    dpCharge,
    totalCharges,
    totalCost,
    costPerShare: toNpr(toPaisa(totalCost) / shares),
  };
}

export interface SellResult {
  shares: number;
  sellPrice: number;
  grossSellAmount: number;
  brokerCommission: number;
  sebonFee: number;
  dpCharge: number;
  capitalGainTax: number;
  totalCharges: number; // includes CGT
  netReceivable: number; // gross - all charges incl CGT
  // P/L vs the original buy
  totalBuyCost?: number;
  netProfit?: number; // positive = profit, negative = loss
  roiPercent?: number;
  breakEvenPrice?: number; // sell price at which net profit = 0
}

export function calculateSell(opts: {
  shares: number;
  sellPrice: number;
  buyPrice?: number;
  holdingDays?: number;
  investorType?: InvestorType;
  cfg?: ChargeConfig;
  /** internal: skip break-even solving to avoid recursion */
  _skipBreakEven?: boolean;
}): SellResult {
  const {
    shares,
    sellPrice,
    buyPrice,
    holdingDays = 0,
    investorType = "individual",
    cfg = DEFAULT_CONFIG,
  } = opts;

  if (shares <= 0 || sellPrice <= 0) {
    throw new Error("Shares and sell price must be positive.");
  }

  const grossSellAmount = toNpr(toPaisa(sellPrice) * shares);
  const commission = brokerCommission(grossSellAmount, cfg);
  const sebonFee = toNpr(toPaisa(grossSellAmount) * cfg.sebonFeeRate);
  const dpCharge = cfg.dpCharge;

  // CGT is on the realized gain net of buy & sell transaction charges.
  let capitalGainTax = 0;
  let totalBuyCost: number | undefined;
  let realizedGain = 0;

  const cgtRate =
    investorType === "institutional"
      ? cfg.cgt.institutional
      : holdingDays > cfg.longTermHoldingDays
        ? cfg.cgt.individualLongTerm
        : cfg.cgt.individualShortTerm;

  if (buyPrice !== undefined && buyPrice > 0) {
    const buy = calculateBuy(shares, buyPrice, cfg);
    totalBuyCost = buy.totalCost;
    // taxable gain = (gross sell - sell-side commission & sebon) - total buy cost
    const sellSideCosts = toNpr(toPaisa(commission) + toPaisa(sebonFee));
    const netSellBeforeCgt = toNpr(toPaisa(grossSellAmount) - toPaisa(sellSideCosts));
    realizedGain = toNpr(toPaisa(netSellBeforeCgt) - toPaisa(totalBuyCost));
    if (realizedGain > 0) {
      capitalGainTax = toNpr(toPaisa(realizedGain) * cgtRate);
    }
  }

  const totalCharges = toNpr(
    toPaisa(commission) + toPaisa(sebonFee) + toPaisa(dpCharge) + toPaisa(capitalGainTax)
  );
  const netReceivable = toNpr(toPaisa(grossSellAmount) - toPaisa(totalCharges));

  const result: SellResult = {
    shares,
    sellPrice,
    grossSellAmount,
    brokerCommission: commission,
    sebonFee,
    dpCharge,
    capitalGainTax,
    totalCharges,
    netReceivable,
  };

  if (totalBuyCost !== undefined) {
    const netProfit = toNpr(toPaisa(netReceivable) - toPaisa(totalBuyCost));
    result.totalBuyCost = totalBuyCost;
    result.netProfit = netProfit;
    result.roiPercent = totalBuyCost > 0 ? toNpr((netProfit / totalBuyCost) * 10000) / 100 : 0;
    if (!opts._skipBreakEven) {
      result.breakEvenPrice = solveBreakEven(opts.shares, buyPrice!, holdingDays, investorType, cfg);
    }
  }

  return result;
}

/**
 * Break-even sell price: lowest sell price where net profit >= 0.
 * Charges scale with price, so we solve numerically (bisection).
 */
function solveBreakEven(
  shares: number,
  buyPrice: number,
  holdingDays: number,
  investorType: InvestorType,
  cfg: ChargeConfig
): number {
  const buy = calculateBuy(shares, buyPrice, cfg);
  let lo = buyPrice;
  let hi = buyPrice * 2;
  // expand hi until profit positive (safety cap)
  for (let i = 0; i < 40; i++) {
    const r = calculateSell({ shares, sellPrice: hi, buyPrice, holdingDays, investorType, cfg, _skipBreakEven: true });
    if ((r.netProfit ?? -1) >= 0) break;
    hi *= 1.5;
  }
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const r = calculateSell({ shares, sellPrice: mid, buyPrice, holdingDays, investorType, cfg, _skipBreakEven: true });
    if ((r.netProfit ?? 0) >= 0) hi = mid;
    else lo = mid;
  }
  void buy;
  return Math.round(hi * 100) / 100;
}
