"use client";

import { useEffect } from "react";

const SOURCE = "lilyslab.xyz";

/**
 * Big platforms: their owners don't read referral tags from a personal site,
 * so tagging them would only make the links longer.
 */
const SKIP_HOSTS = [
  "github.com",
  "gitlab.com",
  "youtube.com",
  "youtu.be",
  "wikipedia.org",
  "wikimedia.org",
  "google.com",
  "x.com",
  "twitter.com",
  "linkedin.com",
  "instagram.com",
  "facebook.com",
  "tiktok.com",
  "pinterest.com",
  "reddit.com",
  "amazon.com",
  "apple.com",
  "spotify.com",
  "netflix.com",
  "archive.org",
  "goodreads.com",
  "mastodon.social",
  "bsky.app",
];

/** Hosts where an extra query parameter can break a signed or exact URL. */
const NEVER_TOUCH_HOSTS = [
  "firebasestorage.googleapis.com",
  "storage.googleapis.com",
  "res.cloudinary.com",
  "amazonaws.com",
  "cloudfront.net",
];

const matches = (host: string, list: string[]) =>
  list.some((domain) => host === domain || host.endsWith(`.${domain}`));

/** The link with Lily's Lab's referral tags added, or null if it should stay as it is. */
export function withUtm(link: HTMLAnchorElement): string | null {
  if (link.hasAttribute("data-no-utm") || link.closest("[data-no-utm]")) return null;

  let url: URL;
  try {
    url = new URL(link.href, window.location.href);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "");
  if (!url.protocol.startsWith("http")) return null;
  if (url.hostname === window.location.hostname || host === SOURCE) return null;
  if (matches(host, SKIP_HOSTS) || matches(host, NEVER_TOUCH_HOSTS)) return null;
  // Already tagged (by me, or by whoever shared it): leave their tags alone.
  if ([...url.searchParams.keys()].some((key) => key.startsWith("utm_"))) return null;
  // A file download or a link that's only an anchor gains nothing from tags.
  if (/\.(pdf|zip|png|jpe?g|gif|webp|svg|mp3|mp4|mov)$/i.test(url.pathname)) return null;

  url.searchParams.set("utm_source", SOURCE);
  url.searchParams.set("utm_medium", "referral");
  return url.toString();
}

/**
 * Tags links to other websites as coming from Lily's Lab, so their owners can
 * see the visit in their own analytics. The tags are added at the moment a
 * link is used, so the pages (and what search engines see) keep clean links.
 * Add `data-no-utm` to a link, or to anything around it, to leave it as it is.
 */
export function OutboundUtm() {
  useEffect(() => {
    const tag = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const tagged = withUtm(link);
      if (tagged) link.href = tagged;
    };
    // mousedown covers left, middle and right click (open in new tab, copy
    // link); click covers the keyboard. Capture phase runs before anything
    // else can stop the event.
    document.addEventListener("mousedown", tag, true);
    document.addEventListener("click", tag, true);
    document.addEventListener("touchstart", tag, { capture: true, passive: true });
    return () => {
      document.removeEventListener("mousedown", tag, true);
      document.removeEventListener("click", tag, true);
      document.removeEventListener("touchstart", tag, true);
    };
  }, []);

  return null;
}
