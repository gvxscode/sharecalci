"use client";

import { useMemo, useState } from "react";
import { calculateBuy, calculateSell, InvestorType } from "@/lib/nepse/engine";

type Mode = "sell" | "buy";

const npr = (n: number) =>
  "Rs " + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ShareCalculator() {
  const [mode, setMode] = useState<Mode>("sell");
  const [symbol, setSymbol] = useState("");
  const [shares, setShares] = useState<string>("100");
  const [buyPrice, setBuyPrice] = useState<string>("500");
  const [sellPrice, setSellPrice] = useState<string>("600");
  const [holdingDays, setHoldingDays] = useState<string>("400");
  const [investor, setInvestor] = useState<InvestorType>("individual");

  const result = useMemo(() => {
    const q = Number(shares);
    const bp = Number(buyPrice);
    const sp = Number(sellPrice);
    if (!q || q <= 0) return null;
    try {
      if (mode === "buy") {
        if (!bp || bp <= 0) return null;
        return { kind: "buy" as const, data: calculateBuy(q, bp) };
      }
      if (!sp || sp <= 0) return null;
      return {
        kind: "sell" as const,
        data: calculateSell({
          shares: q,
          sellPrice: sp,
          buyPrice: bp > 0 ? bp : undefined,
          holdingDays: Number(holdingDays) || 0,
          investorType: investor,
        }),
      };
    } catch {
      return null;
    }
  }, [mode, shares, buyPrice, sellPrice, holdingDays, investor]);

  return (
    <div className="calc">
      <div className="tabs">
        <button data-active={mode === "sell"} onClick={() => setMode("sell")}>
          Sell
        </button>
        <button data-active={mode === "buy"} onClick={() => setMode("buy")}>
          Buy
        </button>
      </div>

      <div className="grid">
        <label>
          <span>Symbol</span>
          <input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            placeholder="e.g. NABIL"
          />
        </label>
        <label>
          <span>Quantity (kitta)</span>
          <input
            inputMode="numeric"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
          />
        </label>
        <label>
          <span>Buy price (Rs)</span>
          <input inputMode="decimal" value={buyPrice} onChange={(e) => setBuyPrice(e.target.value)} />
        </label>
        {mode === "sell" && (
          <>
            <label>
              <span>Sell price (Rs)</span>
              <input
                inputMode="decimal"
                value={sellPrice}
                onChange={(e) => setSellPrice(e.target.value)}
              />
            </label>
            <label>
              <span>Holding period (days)</span>
              <input
                inputMode="numeric"
                value={holdingDays}
                onChange={(e) => setHoldingDays(e.target.value)}
              />
            </label>
            <label>
              <span>Investor type</span>
              <select value={investor} onChange={(e) => setInvestor(e.target.value as InvestorType)}>
                <option value="individual">Individual</option>
                <option value="institutional">Institutional</option>
              </select>
            </label>
          </>
        )}
      </div>

      {result && result.kind === "buy" && (
        <div className="result">
          <Row label="Transaction amount" value={npr(result.data.transactionAmount)} />
          <Row label="Broker commission" value={npr(result.data.brokerCommission)} muted />
          <Row label="SEBON fee (0.015%)" value={npr(result.data.sebonFee)} muted />
          <Row label="DP charge" value={npr(result.data.dpCharge)} muted />
          <Row label="Total charges" value={npr(result.data.totalCharges)} />
          <Row label="Total cost" value={npr(result.data.totalCost)} strong />
          <Row label="Cost per share" value={npr(result.data.costPerShare)} strong />
        </div>
      )}

      {result && result.kind === "sell" && (
        <div className="result">
          <Row label="Gross sell amount" value={npr(result.data.grossSellAmount)} />
          <Row label="Broker commission" value={npr(result.data.brokerCommission)} muted />
          <Row label="SEBON fee (0.015%)" value={npr(result.data.sebonFee)} muted />
          <Row label="DP charge" value={npr(result.data.dpCharge)} muted />
          <Row label="Capital gain tax" value={npr(result.data.capitalGainTax)} muted />
          <Row label="Total deductions" value={npr(result.data.totalCharges)} />
          <Row label="Net receivable" value={npr(result.data.netReceivable)} strong />
          {result.data.netProfit !== undefined && (
            <>
              <hr />
              <Row
                label={result.data.netProfit >= 0 ? "Net profit" : "Net loss"}
                value={npr(Math.abs(result.data.netProfit))}
                tone={result.data.netProfit >= 0 ? "pos" : "neg"}
                strong
              />
              <Row
                label="ROI"
                value={`${result.data.roiPercent?.toFixed(2)}%`}
                tone={(result.data.roiPercent ?? 0) >= 0 ? "pos" : "neg"}
              />
              {result.data.breakEvenPrice !== undefined && (
                <Row label="Break-even price" value={npr(result.data.breakEvenPrice)} />
              )}
            </>
          )}
        </div>
      )}

      <p className="disclaimer">
        Reference only. Commission uses the post-2081 BS slab. Verify current rates with your broker
        or SEBON before trading. Not financial advice.
      </p>
    </div>
  );
}

function Row({
  label,
  value,
  muted,
  strong,
  tone,
}: {
  label: string;
  value: string;
  muted?: boolean;
  strong?: boolean;
  tone?: "pos" | "neg";
}) {
  return (
    <div className="row" data-muted={muted} data-strong={strong} data-tone={tone}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
