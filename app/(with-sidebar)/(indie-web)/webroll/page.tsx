import type { Metadata } from "next";
import { getWebrollDirectory } from "@/lib/garden/webroll-directory";
import { WebrollDirectory } from "./webroll-directory";

// "New" depends on today's date, so the page is rebuilt every hour: a NEW badge
// drops off after a week even when nothing has been deployed.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Webroll",
  description:
    "A hand-picked directory of the independent web: personal sites, digital gardens, wikis, tiny sites and directories, made by people, not algorithms.",
  alternates: {
    canonical: "/webroll",
    types: { "application/rss+xml": [{ url: "/webroll/feed.xml", title: "Lily's Webroll: new sites" }] },
  },
  openGraph: {
    type: "website",
    url: "/webroll",
    title: "Lily's Webroll · a directory of the independent web",
    description: "Personal sites, digital gardens and small corners of the web, found and checked by hand.",
    siteName: "Lily's Lab",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Lily's Lab" }],
  },
};

export default async function WebrollPage() {
  const { sites, knownAddresses } = await getWebrollDirectory();
  return <WebrollDirectory sites={sites} knownAddresses={knownAddresses} />;
}
