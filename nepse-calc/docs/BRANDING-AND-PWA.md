# NepCalc — Brand, UI & PWA Guide

## Brand identity
- **Name:** NepCalc (wordmark: "Nep" in ink, "Calc" in emerald)
- **Mark:** ascending candlestick bars + trend arrow = growth/markets
- **Display font:** Fraunces (serif, characterful) for headings
- **Body font:** Plus Jakarta Sans
- **Palette:**
  - Base navy `#070f1a` / `#0a1828`
  - Emerald `#10b981`, bright `#34e0a0` (primary accent, doubles as "gain")
  - Loss red `#ff5e57`
  - Neutral blue `#3b87f0`
- Color coding: green = profit, red = loss, emerald hero card = key result.

## Icon set (all generated in /public/icons)
- `favicon.ico` (16/32), `favicon-16/32.png`
- `apple-touch-icon.png` (180)
- `icon-192/256/384/512.png` (PWA)
- `maskable-512.png` (Android adaptive, 20% safe padding)
- Source of truth: `/brand/icon-master.svg` — regenerate PNGs by re-running the
  cairosvg script if you tweak the SVG.

## Share feature
`src/components/ActionMenu.tsx` — top-right dropdown (Share / Rate / About /
Support). Share uses `navigator.share()`, falls back to clipboard + toast.
Set `NEXT_PUBLIC_APP_URL` to your Vercel domain.

## PWA
- `public/manifest.json` — linked via `metadata.manifest` in layout.
- `public/sw.js` — network-first navigation, cache-first assets, offline shell.
- `src/components/pwa/RegisterSW.tsx` — registers the SW (already in layout).
- `src/hooks/useInstallPrompt.ts` — capture `beforeinstallprompt` for a custom
  "Install app" button. Example:
  ```tsx
  const { canInstall, promptInstall } = useInstallPrompt();
  {canInstall && <button onClick={promptInstall}>Install app</button>}
  ```

## The demo
`/demo/index.html` is a standalone, self-contained version of the full redesign
(real engine logic, animated count-up results, share menu, mobile bottom nav).
Open it directly in a browser to preview. It's the design reference — port the
styles into your Next.js components (globals.css + ShareCalculator.tsx).

## Honest scope notes
- Market cards (NEPSE index, gainers/losers, turnover) render an empty
  "connect a source" state on purpose — NEPSE has no official API. Wire a
  `QuoteProvider` (see `src/lib/nepse/livedata.ts`) before they show real data.
- The demo uses CSS animations. To match Task 9 exactly, swap them for Framer
  Motion in the React components (the timing/easing values carry over directly).
