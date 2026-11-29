/**
 * Reads my site's numbers from the Umami Cloud API, on the server only, so the
 * API key never reaches a browser. Needs UMAMI_API_KEY and UMAMI_WEBSITE_ID.
 */

const API = (process.env.UMAMI_API_URL || "https://api.umami.is/v1").replace(/\/$/, "");
const TIMEZONE = "Europe/London";

export const RANGES = { "24h": 1, "7d": 7, "30d": 30, "90d": 90 } as const;
export type Range = keyof typeof RANGES;

export type Ranked = [name: string, count: number][];

export interface Statistics {
  range: Range;
  totals: { pageviews: number; visitors: number; visits: number; bounceRate: number; avgVisitSeconds: number };
  previous: { pageviews: number; visitors: number } | null;
  activeNow: number;
  series: { date: string; pageviews: number; visitors: number }[];
  unit: "hour" | "day";
  pages: Ranked;
  referrers: Ranked;
  countries: Ranked;
  cities: Ranked;
  devices: Ranked;
  events: Ranked;
  outboundLinks: Ranked;
  blogrollLinks: Ranked;
}

export class UmamiNotConfigured extends Error {}

/** True once an API key is set (Umami's paid plans), so the custom view can be shown. */
export const hasApiKey = () => Boolean(process.env.UMAMI_API_KEY);

/**
 * The free plan has no API, but Umami can make a read-only share link to the
 * dashboard. Anyone with the link can see the stats, so it stays on the server
 * and is only handed to me.
 */
export function getShareUrl(): string | null {
  const url = process.env.UMAMI_SHARE_URL;
  return url && /^https:\/\/cloud\.umami\.is\/share\//.test(url) ? url : null;
}

const config = () => {
  const key = process.env.UMAMI_API_KEY;
  const websiteId =
    process.env.UMAMI_WEBSITE_ID || process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID || "f38bffac-c72c-4028-b7dd-e882afd91561";
  if (!key || !websiteId) throw new UmamiNotConfigured("Umami isn't set up yet.");
  return { key, websiteId };
};

async function get<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const { key, websiteId } = config();
  const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]));
  const response = await fetch(`${API}/websites/${websiteId}${path}?${query}`, {
    headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Umami said ${response.status} for ${path}`);
  return response.json() as Promise<T>;
}

/** Umami has returned both plain numbers and { value } objects over the years. */
const num = (value: unknown): number =>
  typeof value === "number" ? value : typeof value === "object" && value && "value" in value ? Number((value as { value: number }).value) || 0 : 0;

type Row = { x: string | null; y: number };
const ranked = (rows: Row[] | undefined, limit = 10): Ranked =>
  (rows ?? []).filter((row) => row.x).slice(0, limit).map((row) => [row.x as string, row.y]);

/** Values recorded with a custom event, e.g. which links people clicked out to. */
async function eventValues(event: string, window: { startAt: number; endAt: number }) {
  try {
    const rows = await get<{ value: string; total: number }[]>("/event-data/values", {
      ...window,
      event,
      propertyName: "url",
    });
    return rows.slice(0, 10).map((row): [string, number] => [row.value, row.total]);
  } catch {
    // Older or newer API without this endpoint: the list just stays empty.
    return [];
  }
}

export async function getStatistics(range: Range): Promise<Statistics> {
  const endAt = Date.now();
  const startAt = endAt - RANGES[range] * 86_400_000;
  const window = { startAt, endAt };
  const unit = range === "24h" ? "hour" : "day";
  const metric = (type: string) => get<Row[]>("/metrics", { ...window, type, limit: 10 });

  const [stats, active, views, pages, referrers, countries, cities, devices, events, outbound, blogroll] =
    await Promise.all([
      get<Record<string, unknown>>("/stats", window),
      get<Record<string, unknown>>("/active", {}).catch(() => ({})),
      get<{ pageviews: Row[]; sessions: Row[] }>("/pageviews", { ...window, unit, timezone: TIMEZONE }),
      metric("path"),
      metric("referrer"),
      metric("country"),
      metric("city"),
      metric("device"),
      metric("event"),
      eventValues("external_link_click", window),
      eventValues("blogroll_click", window),
    ]);

  const visits = num(stats.visits);
  const comparison = stats.comparison as Record<string, unknown> | undefined;
  const sessions = new Map((views.sessions ?? []).map((row) => [row.x, row.y]));
  const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
  const country = (code: string) => {
    try {
      return regionNames.of(code) ?? code;
    } catch {
      return code;
    }
  };

  return {
    range,
    totals: {
      pageviews: num(stats.pageviews),
      visitors: num(stats.visitors),
      visits,
      bounceRate: visits ? Math.round((num(stats.bounces) / visits) * 100) : 0,
      avgVisitSeconds: visits ? Math.round(num(stats.totaltime) / visits) : 0,
    },
    previous: comparison ? { pageviews: num(comparison.pageviews), visitors: num(comparison.visitors) } : null,
    activeNow: num((active as Record<string, unknown>).visitors ?? (active as Record<string, unknown>).x),
    series: (views.pageviews ?? []).map((row) => ({
      date: row.x ?? "",
      pageviews: row.y,
      visitors: sessions.get(row.x) ?? 0,
    })),
    unit,
    pages: ranked(pages),
    referrers: ranked(referrers),
    countries: ranked(countries).map(([code, count]) => [country(code), count]),
    cities: ranked(cities),
    devices: ranked(devices),
    events: ranked(events),
    outboundLinks: outbound,
    blogrollLinks: blogroll,
  };
}
