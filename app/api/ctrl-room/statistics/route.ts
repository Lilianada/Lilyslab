import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/ama-auth";
import { RANGES, UmamiNotConfigured, getShareUrl, getStatistics, hasApiKey, type Range } from "@/lib/umami";

export const dynamic = "force-dynamic";

/** My Umami numbers, for the ctrl-room statistics page. Only I can read them. */
export async function GET(request: Request) {
  if (!(await verifyAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Free plan: no API, so hand back the dashboard's share link instead.
  const shareUrl = getShareUrl();
  if (!hasApiKey() && shareUrl) {
    return NextResponse.json({ shareUrl }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const asked = new URL(request.url).searchParams.get("range") ?? "30d";
  const range: Range = asked in RANGES ? (asked as Range) : "30d";

  try {
    return NextResponse.json(await getStatistics(range), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof UmamiNotConfigured) {
      return NextResponse.json({ error: error.message, notConfigured: true }, { status: 503 });
    }
    console.error("Umami statistics error:", error);
    return NextResponse.json({ error: "Couldn't reach Umami just now." }, { status: 502 });
  }
}
