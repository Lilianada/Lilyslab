"use client";

import { useEffect } from "react";
import Script from "next/script";
import { EVENTS, track } from "@/lib/analytics";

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

/**
 * Loads Umami on the live site only, and turns link clicks into events: links
 * on the webroll, links out of the site, and the RSS feed. The welcome audio
 * and the wander button record their own events.
 */
export function Umami() {
  useEffect(() => {
    if (!WEBSITE_ID) return;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a");
      if (!link) return;
      const found = eventForLink(link as HTMLAnchorElement);
      if (found) track(...found);
    };
    // Capture phase, so it still runs when a link stops the click from bubbling.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!WEBSITE_ID) return null;
  return (
    <Script
      src={SCRIPT_URL}
      data-website-id={WEBSITE_ID}
      data-domains={`${SITE_HOST},www.${SITE_HOST}`}
      strategy="afterInteractive"
    />
  );
}
