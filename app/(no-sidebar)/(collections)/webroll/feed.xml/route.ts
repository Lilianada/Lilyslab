import { getWebrollDirectory } from "@/lib/garden/webroll-directory";
import { categoryInfo } from "@/lib/webroll-categories";
import { SITE_URL } from "@/lib/seo";

// Built with each deploy, which is when new sites are added.
export const dynamic = "force-static";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The newest sites in the webroll, so people can follow along as it grows. */
export async function GET() {
  const { sites } = await getWebrollDirectory();
  const newest = sites
    .filter((site) => site.added)
    .sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title))
    .slice(0, 50);

  const items = newest
    .map((site) => {
      const shelf = categoryInfo(site.category)?.label ?? site.category;
      const description = `${site.notes ? `${site.notes} ` : ""}(${shelf}, ${site.address})`;
      return `    <item>
      <title>${escape(site.title)}</title>
      <link>${escape(site.url)}</link>
      <guid isPermaLink="false">webroll:${escape(site.address)}</guid>
      <pubDate>${new Date(site.added).toUTCString()}</pubDate>
      <category>${escape(shelf)}</category>
      <description>${escape(description)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Lily's Webroll: new sites</title>
    <link>${SITE_URL}/webroll</link>
    <atom:link href="${SITE_URL}/webroll/feed.xml" rel="self" type="application/rss+xml" />
    <description>Personal websites, digital gardens and small corners of the independent web, as they're added to Lily's webroll.</description>
    <language>en</language>
${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
