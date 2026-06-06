import { describe, it, expect } from "vitest";
import { calculateBuy, calculateSell, brokerCommission } from "./engine";

describe("brokerCommission slabs", () => {
  it("uses 0.36% for amounts <= 500k", () => {
    expect(brokerCommission(50_000)).toBe(180); // 50000 * 0.0036
  });
  it("uses 0.33% for the next slab", () => {
    expect(brokerCommission(1_000_000)).toBe(3300); // 1,000,000 * 0.0033
  });
  it("applies the Rs 10 minimum", () => {
    expect(brokerCommission(1000)).toBe(10); // 1000 * 0.0036 = 3.6 -> min 10
  });
});

describe("calculateBuy", () => {
  it("computes total cost and cost per share", () => {
    const r = calculateBuy(100, 500);
    expect(r.transactionAmount).toBe(50_000);
    expect(r.brokerCommission).toBe(180);
    expect(r.sebonFee).toBe(7.5);
    expect(r.dpCharge).toBe(25);
    expect(r.totalCost).toBe(50_212.5);
    expect(r.costPerShare).toBe(502.13);
  });
});

describe("calculateSell", () => {
  it("computes net receivable with CGT on profit (long-term)", () => {
    const r = calculateSell({
      shares: 100,
      sellPrice: 600,
      buyPrice: 500,
      holdingDays: 400, // long term -> 5%
    });
    // gross = 60000, comm 0.36% = 216, sebon = 9, dp = 25
    expect(r.grossSellAmount).toBe(60_000);
    expect(r.brokerCommission).toBe(216);
    expect(r.sebonFee).toBe(9);
    // net sell before cgt = 60000 - 216 - 9 = 59775
    // buy total cost = 50212.5 -> gain = 9562.5 -> cgt 5% = 478.13
    expect(r.capitalGainTax).toBe(478.13);
    expect(r.netProfit).toBeGreaterThan(0);
  });

  it("charges no CGT when there is a loss", () => {
    const r = calculateSell({ shares: 100, sellPrice: 400, buyPrice: 500, holdingDays: 400 });
    expect(r.capitalGainTax).toBe(0);
    expect(r.netProfit!).toBeLessThan(0);
  });

  it("uses 7.5% for short-term holding", () => {
    const lt = calculateSell({ shares: 100, sellPrice: 600, buyPrice: 500, holdingDays: 400 });
    const st = calculateSell({ shares: 100, sellPrice: 600, buyPrice: 500, holdingDays: 100 });
    expect(st.capitalGainTax).toBeGreaterThan(lt.capitalGainTax);
  });
});
