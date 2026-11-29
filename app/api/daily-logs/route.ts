import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/ama-auth";
import { getAllDailyLogs, toDisplayLogs } from "@/lib/garden/daily-logs";

export const dynamic = "force-dynamic";

/** My daily logs are private: only I can read them, once signed in. */
export async function GET(request: Request) {
  if (!(await verifyAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const logs = toDisplayLogs(await getAllDailyLogs());
  return NextResponse.json({ logs }, { headers: { "Cache-Control": "private, no-store" } });
}
