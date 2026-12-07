import { NextResponse } from "next/server";

const FALLBACK_USD_NGN_RATE = 1400;

async function fetchFromErApi(): Promise<number | null> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 21600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { rates?: { NGN?: number } };
    const rate = data?.rates?.NGN;
    return typeof rate === "number" && rate > 100 ? rate : null;
  } catch {
    return null;
  }
}

async function fetchFromCurrencyApi(): Promise<number | null> {
  try {
    const res = await fetch(
      "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
      { next: { revalidate: 21600 } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { usd?: { ngn?: number } };
    const rate = data?.usd?.ngn;
    return typeof rate === "number" && rate > 100 ? rate : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const liveRate = (await fetchFromErApi()) ?? (await fetchFromCurrencyApi());
  if (liveRate) {
    return NextResponse.json({
      rate: Math.round(liveRate * 100) / 100,
      source: "live" as const,
    });
  }

  return NextResponse.json({
    rate: FALLBACK_USD_NGN_RATE,
    source: "fallback" as const,
  });
}
