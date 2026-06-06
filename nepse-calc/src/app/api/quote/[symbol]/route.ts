import { NextResponse } from "next/server";
import { getProvider } from "@/lib/nepse/livedata";

// GET /api/quote/NABIL  -> live quote or 204 (manual fallback)
export async function GET(
  _req: Request,
  { params }: { params: { symbol: string } }
) {
  const provider = getProvider();
  const quote = await provider.getQuote(params.symbol.toUpperCase());
  if (!quote) return new NextResponse(null, { status: 204 }); // client falls back to manual entry
  return NextResponse.json(quote);
}
