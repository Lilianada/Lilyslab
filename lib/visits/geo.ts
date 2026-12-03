/** Where I am, for distances and the "Me" dot on the map. */
export const HOME = { city: "Abuja", lat: 9.0765, lon: 7.3986, timeZone: "Africa/Lagos" } as const;

/** Great-circle distance in kilometres. */
export function distanceKm(lat1: number, lon1: number, lat2: number = HOME.lat, lon2: number = HOME.lon) {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a))));
}

/** 🇳🇬 from "NG". */
export const flag = (code: string) =>
  /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "🌐";

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/** "Nigeria" from "NG". */
export function countryName(code: string) {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * The part of the site a path belongs to: "/" is home, "/garden/essays/x" is
 * essays, "/about" is about. Visits are counted per part, not per page.
 */
export function sectionOf(path: string) {
  const parts = path.toLowerCase().split("/").filter(Boolean);
  if (parts.length === 0) return "home";
  const section = (parts[0] === "garden" || parts[0] === "playground") && parts[1] ? parts[1] : parts[0];
  return section.slice(0, 40);
}

const SECTION_LABELS: Record<string, string> = {
  home: "Home",
  "ask-me-anything": "AMA",
  rss: "RSS Feed",
  "wants-to-do": "100 Wants",
  "bucket-list": "Career Bucket List",
  "burn-cd": "Burn CD",
  "webroll-v1": "Old Webroll",
  "100pics": "100 Pics",
  "365days": "365 Days",
  "ctrl-room": "CTRL Room",
  todo: "Todo",
  then: "Then",
}

/** "Media digest" from "media-digest". */
export const sectionLabel = (section: string) =>
  SECTION_LABELS[section] ?? section.charAt(0).toUpperCase() + section.slice(1).replace(/-/g, " ");
