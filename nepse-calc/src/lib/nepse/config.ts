/**
 * NEPSE charge configuration — single source of truth.
 *
 * In production these values come from a `charge_config` table (see prisma/schema.prisma)
 * editable from the admin panel. This file is the typed shape + seed defaults.
 *
 * RATES VERIFIED: current as of 2025/26 (post Jestha 1, 2081 BS, -10% commission revision).
 * Commission already INCLUDES the NEPSE exchange cut (20% of commission) and SEBON
 * regulatory fee (0.6% of commission). The 0.015% SEBON transaction fee is SEPARATE
 * and added on top. Do not double-count.
 *
 * ALWAYS verify against your broker / SEBON before relying on these for real trades.
 */

export interface CommissionSlab {
  /** inclusive upper bound of transaction amount in NPR; null = no upper bound */
  upTo: number | null;
  /** commission as a fraction, e.g. 0.0036 = 0.36% */
  rate: number;
}

export interface ChargeConfig {
  /** Broker commission slabs for EQUITY, evaluated low→high, first match wins. */
  equityCommissionSlabs: CommissionSlab[];
  /** Minimum broker commission in NPR (whichever is higher vs slab %). */
  minCommission: number;
  /** SEBON transaction fee as fraction of transaction amount. */
  sebonFeeRate: number;
  /** Flat DP charge per scrip per transaction (NPR). */
  dpCharge: number;
  /** Capital Gains Tax rates (fraction of net gain). */
  cgt: {
    individualLongTerm: number; // held > 365 days
    individualShortTerm: number; // held <= 365 days
    institutional: number;
  };
  /** Threshold in days separating long/short term holding. */
  longTermHoldingDays: number;
}

export const DEFAULT_CONFIG: ChargeConfig = {
  equityCommissionSlabs: [
    { upTo: 500_000, rate: 0.0036 },
    { upTo: 2_500_000, rate: 0.0033 },
    { upTo: 5_000_000, rate: 0.0031 },
    { upTo: 10_000_000, rate: 0.0027 },
    { upTo: null, rate: 0.0024 },
  ],
  minCommission: 10,
  sebonFeeRate: 0.00015,
  dpCharge: 25,
  cgt: {
    individualLongTerm: 0.05,
    individualShortTerm: 0.075,
    institutional: 0.1,
  },
  longTermHoldingDays: 365,
};
