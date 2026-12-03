import type { Metadata } from "next"
import { headers } from "next/headers"
import { geoFromHeaders } from "@/lib/visits/request-geo"
import { getTotal } from "@/lib/visits/vercel"
import VisitsClient from "./visits-client"

export const metadata: Metadata = {
  title: "Visits",
  description: "Where people land on this site from, updated as they happen.",
  alternates: { canonical: "/visits" },
}

/**
 * Read per request: the hello line greets each visitor from their own city,
 * which Vercel works out from the request and nothing stores.
 */
export default async function VisitsPage() {
  const you = geoFromHeaders(await headers())
  const fromYourCountry = you.country ? await getTotal(you.country).catch(() => null) : null
  return <VisitsClient you={you} fromYourCountry={fromYourCountry} />
}
