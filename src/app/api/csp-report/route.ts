import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const raw = await req.text();
    if (!raw || raw.length > 16_384) {
      return new NextResponse(null, { status: 204 });
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const report =
      parsed["csp-report"] && typeof parsed["csp-report"] === "object"
        ? (parsed["csp-report"] as Record<string, unknown>)
        : parsed;

    const directive = String(
      report["violated-directive"] || report["effective-directive"] || "unknown"
    ).slice(0, 120);
    const blockedUri = String(report["blocked-uri"] || "unknown")
      .split("?")[0]
      .slice(0, 200);
    const documentUri = String(report["document-uri"] || "unknown")
      .split("?")[0]
      .slice(0, 200);

    console.info("[csp-report]", { directive, blockedUri, documentUri });
  } catch {
    // Ignore malformed CSP reports cleanly
  }

  return new NextResponse(null, { status: 204 });
}
