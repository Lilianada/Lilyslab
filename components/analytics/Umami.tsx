"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { useAuth } from "@/contexts/auth-context";
import { EVENTS, cameFromVercel, excludeThisBrowser, isExcluded, track } from "@/lib/analytics";

// Public by design: it appears in every page's source, so it can live here.
const WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID || "f38bffac-c72c-4028-b7dd-e882afd91561";
const SCRIPT_URL = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL || "https://cloud.umami.is/script.js";
const SITE_HOST = "lilyslab.xyz";

/** Sorts a click on a link into one of my custom events. */
function eventForLink(link: HTMLAnchorElement): [string, Record<string, string>] | null {
  const href = link.getAttribute("href") || "";
  if (href === "/feed" || href.startsWith("/feed?") || href.endsWith("/feed.xml")) {
    return [EVENTS.rssSubscribeClick, { from: window.location.pathname }];
  }

  let url: URL;
  try {
    url = new URL(link.href, window.location.href);
  } catch {
    return null;
  }
  if (!url.protocol.startsWith("http") || url.hostname === window.location.hostname) return null;

  const data = { url: `${url.hostname}${url.pathname}`.replace(/\/$/, ""), from: window.location.pathname };
  return window.location.pathname.startsWith("/webroll")
    ? [EVENTS.blogrollClick, data]
    : [EVENTS.externalLinkClick, data];
}

const LIVE_HOSTS = [SITE_HOST, `www.${SITE_HOST}`];

/**
 * Loads Umami on the live site only, and turns link clicks into events: links
 * on the webroll, links out of the site, and the RSS feed. The welcome audio
 * and the wander button record their own events.
 *
 * Never counts me: not on localhost or previews, not in any browser I've signed
 * in on as admin, and not in a browser I've opened once with ?notrack (for
 * devices where I don't sign in).
 */
export function Umami() {
  const { isAdmin } = useAuth();
  const [enabled, setEnabled] = useState(false);

  // Signed in as me: this browser is mine, so stop counting it for good.
  useEffect(() => {
    if (isAdmin) {
      excludeThisBrowser();
      setEnabled(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    // ?notrack, or arriving from the Vercel dashboard while testing a deploy: this browser is mine.
    if (new URLSearchParams(window.location.search).has("notrack") || cameFromVercel()) excludeThisBrowser();
    setEnabled(
      Boolean(WEBSITE_ID) && LIVE_HOSTS.includes(window.location.hostname) && !navigator.webdriver && !isExcluded()
    );
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link) return;
      const found = eventForLink(link as HTMLAnchorElement);
      if (found) track(...found);
    };
    // Capture phase, so it still runs when a link stops the click from bubbling.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [enabled]);

  if (!enabled) return null;
  return (
    <Script
      src={SCRIPT_URL}
      data-website-id={WEBSITE_ID}
      data-domains={LIVE_HOSTS.join(",")}
      strategy="afterInteractive"
    />
  );
}
