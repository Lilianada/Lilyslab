"use client";

import { Analytics } from "@vercel/analytics/next";
import { isExcluded } from "@/lib/analytics";

/** Vercel Analytics, skipping my own browser just like Umami does. */
export function VercelAnalytics() {
  return <Analytics beforeSend={(event) => (isExcluded() ? null : event)} />;
}
