/**
 * Umami analytics helpers. Umami counts visits without cookies and without
 * collecting anything personal.
 */

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, string | number | boolean>) => void };
  }
}

/** The custom events sent to Umami. */
export const EVENTS = {
  welcomeAudioPlay: "welcome_audio_play",
  blogrollClick: "blogroll_click",
  rssSubscribeClick: "rss_subscribe_click",
  externalLinkClick: "external_link_click",
  randomPageClick: "random_page_click",
} as const;

/** Records a custom event. Does nothing if Umami isn't loaded (dev, blockers, or me). */
export function track(name: string, data?: Record<string, string | number | boolean>) {
  try {
    window.umami?.track(name, data);
  } catch {
    // Analytics should never break the page.
  }
}

const EXCLUDE_KEY = "umami.disabled";

/** Umami skips any browser that has this set, so my own visits aren't counted. */
export function excludeThisBrowser() {
  try {
    localStorage.setItem(EXCLUDE_KEY, "1");
  } catch {
    // Storage is blocked, nothing to do.
  }
}

/** True when this page was opened from the Vercel dashboard, which only I use to reach the site. */
export function cameFromVercel() {
  try {
    const host = new URL(document.referrer).hostname;
    return host === "vercel.com" || host.endsWith(".vercel.com");
  } catch {
    return false;
  }
}

/**
 * Whether this browser has been marked as mine. Opening the site from the
 * Vercel dashboard marks it too, so testing a deploy doesn't count as a visit.
 */
export function isExcluded() {
  try {
    if (cameFromVercel()) excludeThisBrowser();
    return localStorage.getItem(EXCLUDE_KEY) === "1";
  } catch {
    return false;
  }
}
