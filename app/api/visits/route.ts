import { NextResponse } from "next/server";
import { AnalyticsNotConfigured, getVisitStats } from "@/lib/visits/vercel";

/** The numbers for the public /visits page, from Vercel Web Analytics. Cached at the edge for a minute. */
export async function GET() {
  try {
    return NextResponse.json(await getVisitStats(), {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    if (error instanceof AnalyticsNotConfigured) {
      console.warn(`Visits page: ${error.message}`);
      return NextResponse.json({ error: "Not connected yet.", notConfigured: true }, { status: 503 });
    }
    console.error("Error reading Vercel Web Analytics:", error);
    return NextResponse.json({ error: "Couldn't reach Vercel Web Analytics just now." }, { status: 502 });
  }
}
