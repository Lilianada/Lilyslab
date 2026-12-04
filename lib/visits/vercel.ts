import { HOME, sectionOf } from "./geo"

/**
 * The public /visits page's numbers, read from Vercel Web Analytics on the server
 * so the token never reaches a browser. Needs VERCEL_ANALYTICS_TOKEN (or
 * VERCEL_API_TOKEN) and VERCEL_PROJECT_ID; VERCEL_TEAM_ID when the project
 * belongs to a team.
 *
 * Vercel keeps page views by country, device, browser, page and referrer, by hour
 * or day. It keeps no cities and no single visits, so the page shows none.
 */

const API = "https://api.vercel.com/v1/query/web-analytics/visits"
/** Vercel's Hobby plan reports on the last 30 days; Pro goes further, but 30 keeps it simple. */
export const WINDOW_DAYS = 30
/** Vercel's numbers are a little behind anyway; a minute of caching keeps the API calls down. */
const REVALIDATE_SECONDS = 60

export class AnalyticsNotConfigured extends Error {}

type Row = Record<string, string | number | null> & { pageviews: number; visitors: number }
type Ranked = [name: string, count: number][]

function config() {
  const token = process.env.VERCEL_ANALYTICS_TOKEN || process.env.VERCEL_API_TOKEN
  const projectId = process.env.VERCEL_PROJECT_ID
  if (!token || !projectId) throw new AnalyticsNotConfigured("Vercel Web Analytics isn't connected yet.")
  return { token, projectId, teamId: process.env.VERCEL_TEAM_ID }
}

async function query<T>(endpoint: "count" | "aggregate", params: Record<string, string | number>): Promise<T> {
  const { token, projectId, teamId } = config()
  const search = new URLSearchParams({ projectId, ...(teamId ? { teamId } : {}) })
  for (const [key, value] of Object.entries(params)) search.set(key, String(value))
  const response = await fetch(`${API}/${endpoint}?${search}`, {
    headers: { Authorization: `Bearer ${token}` },
    next: { revalidate: REVALIDATE_SECONDS },
  })
  // A token that's expired, revoked or can't see this project: the page treats it as not connected yet.
  if (response.status === 401 || response.status === 403) {
    throw new AnalyticsNotConfigured(
      "Vercel rejected the analytics token. Make a new one (Vercel → Account Settings → Tokens), set it as VERCEL_ANALYTICS_TOKEN, and add VERCEL_TEAM_ID if the project is in a team."
    )
  }
  if (!response.ok) throw new Error(`Vercel said ${response.status} for visits/${endpoint} ${params.by ?? ""}`)
  return ((await response.json()) as { data: T }).data
}

const windowParams = () => {
  const until = new Date()
  const since = new Date(until.getTime() - WINDOW_DAYS * 86_400_000)
  // Whole minutes, so a minute's requests share one cached response.
  const minute = (date: Date) => new Date(Math.floor(date.getTime() / 60_000) * 60_000).toISOString()
  return { since: minute(since), until: minute(until) }
}

/** Page views grouped by one dimension, biggest first, without Vercel's "Others" bucket or blanks. */
async function breakdown(by: string, limit: number): Promise<Ranked> {
  const rows = await query<Row[]>("aggregate", { ...windowParams(), by, limit })
  return rows
    .map((row): [string, number] => [String(row[by] ?? ""), row.pageviews])
    .filter(([name]) => name && name !== "Others" && name !== "null")
    .sort((a, b) => b[1] - a[1])
}

/**
 * Page views per hour over the whole window. Vercel answers at most 168 hours
 * per hourly query, so it's asked in six-day pieces, and an hour that two pieces
 * share (Vercel rounds their edges) is only counted once.
 */
async function hourly(): Promise<Row[]> {
  const CHUNK_DAYS = 6
  const end = Math.floor(Date.now() / 3_600_000) * 3_600_000
  const chunks = Array.from({ length: Math.ceil(WINDOW_DAYS / CHUNK_DAYS) }, (_, i) => ({
    since: new Date(end - (i + 1) * CHUNK_DAYS * 86_400_000).toISOString(),
    until: new Date(end - i * CHUNK_DAYS * 86_400_000).toISOString(),
    by: "hour",
  }))
  const byHour = new Map<string, Row>()
  for (const rows of await Promise.all(chunks.map((chunk) => query<Row[]>("aggregate", chunk)))) {
    for (const row of rows) byHour.set(String(row.timestamp), row)
  }
  return [...byHour.values()]
}

/** Page views since Web Analytics was turned on, optionally from one country. */
export async function getTotal(country?: string): Promise<number> {
  const params: Record<string, string> = country && /^[A-Z]{2}$/.test(country) ? { filter: `country eq '${country}'` } : {}
  return (await query<{ pageviews: number }>("count", params)).pageviews ?? 0
}

/** The day ("2026-12-03"), weekday (0 is Monday) and hour of a moment, in my time zone. */
function localTime(at: number) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: HOME.timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(at)
      .map((part) => [part.type, part.value])
  )
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday),
    hour: Number(parts.hour) % 24,
  }
}

export interface VisitStats {
  /** Page views since Web Analytics was turned on. */
  total: number
  windowDays: number
  /** Everything below covers the last `windowDays` days. */
  countries: Ranked
  busiestDay: { day: string; visits: number } | null
  phonePercent: number | null
  topReferrers: Ranked
  topPages: Ranked
  devices: Ranked
  browsers: Ranked
  /** Page views by weekday (0 is Monday) and hour, in my time zone. */
  hours: number[][]
  days: { day: string; visits: number }[]
}

export async function getVisitStats(): Promise<VisitStats> {
  const window = windowParams()
  const [total, dayRows, hourRows, countries, referrers, paths, devices, browsers] = await Promise.all([
    getTotal(),
    query<Row[]>("aggregate", { ...window, by: "day" }),
    hourly(),
    breakdown("country", 100),
    breakdown("referrerHostname", 10),
    breakdown("requestPath", 100),
    breakdown("deviceType", 10),
    breakdown("browserName", 8),
  ])

  // Vercel's buckets are UTC; move each hour into my time before tallying.
  const hours = Array.from({ length: 7 }, () => Array<number>(24).fill(0))
  for (const row of hourRows) {
    const { weekday, hour } = localTime(Date.parse(String(row.timestamp)))
    if (weekday >= 0) hours[weekday][hour] += row.pageviews
  }

  const byDay = new Map(dayRows.map((row) => [String(row.timestamp).slice(0, 10), row.pageviews]))
  const today = new Date().toISOString().slice(0, 10)
  const days = Array.from({ length: WINDOW_DAYS }, (_, i) => {
    const day = new Date(Date.parse(`${today}T12:00:00Z`) - (WINDOW_DAYS - 1 - i) * 86_400_000).toISOString().slice(0, 10)
    return { day, visits: byDay.get(day) ?? 0 }
  })
  const busiest = days.reduce<{ day: string; visits: number } | null>(
    (best, day) => (day.visits > (best?.visits ?? 0) ? day : best),
    null
  )

  // Pages are counted by the part of the site they're in: every essay counts toward Essays.
  const sections = new Map<string, number>()
  for (const [path, count] of paths) {
    const section = sectionOf(path)
    if (section === "ctrl-room") continue // my admin pages, not something visitors see
    sections.set(section, (sections.get(section) ?? 0) + count)
  }

  const deviceTotal = devices.reduce((sum, [, count]) => sum + count, 0)
  const phones = devices.find(([name]) => name.toLowerCase() === "mobile")?.[1] ?? 0

  return {
    total,
    windowDays: WINDOW_DAYS,
    countries,
    busiestDay: busiest,
    phonePercent: deviceTotal ? Math.round((phones / deviceTotal) * 100) : null,
    // vercel.com is me opening the site from the dashboard to test it, not a visitor.
    topReferrers: referrers.filter(([host]) => !/(^|\.)vercel\.com$/.test(host)).slice(0, 8),
    topPages: [...sections.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    devices,
    browsers,
    hours,
    days,
  }
}
