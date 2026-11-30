/**
 * Umami analytics helpers. Umami counts visits without cookies and without
 * collecting anything personal.
 */

declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, string | number | boolean>) => void };
  }
}

/** The custom events the ctrl-room statistics page reports on. */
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

/** Whether this browser has been marked as mine. */
export function isExcluded() {
  try {
    return localStorage.getItem(EXCLUDE_KEY) === "1";
  } catch {
    return false;
  }
}
