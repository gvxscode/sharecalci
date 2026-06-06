import ShareCalculator from "@/components/ShareCalculator";

export default function Home() {
  return (
    <main className="page">
      <header className="hero">
        <div className="brand">NEPSE<span>Calc</span></div>
        <h1>Know the real number before you trade</h1>
        <p>Broker commission, SEBON fee, DP charge, capital gains tax, break-even — all at once.</p>
      </header>
      <ShareCalculator />
    </main>
  );
}
