/**
 * NEPSE live-data adapter.
 *
 * IMPORTANT: NEPSE has NO official public API. Options, in order of reliability:
 *   1. A paid/official data vendor if you obtain one (best for "production").
 *   2. Community APIs / scrapers (e.g. nepse-api projects) — break frequently.
 *   3. Manual entry — always works, and should always be the fallback.
 *
 * This module defines a provider interface so you can swap sources without
 * touching the rest of the app. The default provider returns `null` (no live
 * data) so the UI gracefully falls back to manual price entry. Wire a real
 * provider in `getProvider()` when you have a source you trust.
 */

export interface StockQuote {
  symbol: string;
  name: string;
  sector?: string;
  lastPrice: number;
  changePercent?: number;
  volume?: number;
  asOf: string; // ISO timestamp
  source: string;
}

export interface QuoteProvider {
  name: string;
  getQuote(symbol: string): Promise<StockQuote | null>;
  search(query: string): Promise<Pick<StockQuote, "symbol" | "name" | "sector">[]>;
}

/** No-op provider: forces manual entry. Safe default. */
const manualProvider: QuoteProvider = {
  name: "manual",
  async getQuote() {
    return null;
  },
  async search() {
    return [];
  },
};

/**
 * Example shape for a community-API provider. Left unimplemented on purpose —
 * fill in fetch() against whatever source you choose, cache aggressively
 * (e.g. 60s) since these endpoints are fragile and rate-limited.
 */
// const communityProvider: QuoteProvider = { ... }

export function getProvider(): QuoteProvider {
  // return communityProvider when configured; manual is the safe default.
  return manualProvider;
}
