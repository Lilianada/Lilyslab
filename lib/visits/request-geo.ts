/** Where a request came from, as Vercel's edge works it out (city level, never exact). */
export interface RequestGeo {
  country: string;
  region: string;
  city: string;
  lat: number | null;
  lon: number | null;
}

const coordinate = (value: string | null, limit: number) => {
  const n = Number(value);
  // Two decimals is about a kilometre: plenty for a city dot.
  return value && Number.isFinite(n) && Math.abs(n) <= limit ? Math.round(n * 100) / 100 : null;
};

function decode(value: string | null) {
  try {
    return decodeURIComponent(value ?? "").trim().slice(0, 60);
  } catch {
    return "";
  }
}

export function geoFromHeaders(headers: Headers): RequestGeo {
  const country = headers.get("x-vercel-ip-country") ?? "";
  const region = headers.get("x-vercel-ip-country-region") ?? "";
  return {
    country: /^[A-Z]{2}$/.test(country) ? country : "",
    region: /^[A-Z0-9]{1,3}$/.test(region) ? region : "",
    city: decode(headers.get("x-vercel-ip-city")),
    lat: coordinate(headers.get("x-vercel-ip-latitude"), 90),
    lon: coordinate(headers.get("x-vercel-ip-longitude"), 180),
  };
}
