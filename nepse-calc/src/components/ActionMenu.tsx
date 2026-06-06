"use client";
import { useState } from "react";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://your-app.vercel.app";

// Top-right action menu: Share (Web Share API + clipboard fallback), Rate, About, Support.
export default function ActionMenu({ onToast }: { onToast: (m: string) => void }) {
  const [open, setOpen] = useState(false);

  const share = async () => {
    setOpen(false);
    const data = {
      title: "NEPSE Share Calculator",
      text: "Calculate accurate NEPSE charges and profits instantly.",
      url: APP_URL,
    };
    if (navigator.share) {
      try { await navigator.share(data); } catch {}
    } else {
      try {
        await navigator.clipboard.writeText(data.url);
        onToast("Link copied to clipboard");
      } catch {
        onToast("Copy failed");
      }
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <button aria-label="Menu" onClick={() => setOpen((v) => !v)} className="menu-btn">⋯</button>
      {open && (
        <div className="dropdown open" onClick={(e) => e.stopPropagation()}>
          <button onClick={share}>↗ Share App</button>
          <button onClick={() => onToast("Redirecting to store…")}>★ Rate App</button>
          <button onClick={() => onToast("NepCalc v1.0")}>ⓘ About</button>
          <button onClick={() => onToast("hello@nepcalc.app")}>✉ Contact Support</button>
        </div>
      )}
    </div>
  );
}
