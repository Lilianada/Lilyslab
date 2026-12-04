import type { Metadata } from "next"
import { headers } from "next/headers"
import { geoFromHeaders, type RequestGeo } from "@/lib/visits/request-geo"
import { getTotal } from "@/lib/visits/vercel"
import { REGION_NAMES } from "@/lib/visits/regions"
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
/** Only Vercel's servers add a location, so on my laptop I'm greeted as a stand-in visitor from Lagos. */
const DEV_VISITOR: RequestGeo = { country: "NG", region: "LA", city: "Lagos", lat: 6.45, lon: 3.39 }

export default async function VisitsPage() {
  const fromRequest = geoFromHeaders(await headers())
  const you = !fromRequest.country && process.env.NODE_ENV === "development" ? DEV_VISITOR : fromRequest
  const fromYourCountry = you.country ? await getTotal(you.country).catch(() => null) : null
  // "Lagos" from Vercel's "LA": the state, and the city only if the state is unknown.
  const place = REGION_NAMES[`${you.country}-${you.region}`] || you.city
  return <VisitsClient you={you} place={place} fromYourCountry={fromYourCountry} />
}
