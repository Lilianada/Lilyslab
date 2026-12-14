import { getWebrollLinks } from "./webroll";
import { displayUrl } from "@/lib/webroll-categories";

/** One site as the directory shows it: tidied, deduplicated, with no dead links. */
export interface DirectorySite {
  id: string;
  title: string;
  url: string;
  /** "example.com/notes", shown under the title. */
  address: string;
  /** Just the host, for the site's favicon. */
  host: string;
  category: string;
  notes?: string;
  tags: string[];
  /** When it joined the webroll, as YYYY-MM-DD ("" if unknown). */
  added: string;
  isNew: boolean;
}

/** Sites added in the last this-many days get a NEW badge. After a week, a site isn't new. */
const NEW_FOR_DAYS = 7;

const toDay = (value: unknown) => {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(String(value));
  return isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

/**
 * Everything the directory lists. Links marked `notes: "broken link"` are left out,
 * and a site listed twice keeps the copy with the most to say about it.
 */
export async function getWebrollDirectory(): Promise<{ sites: DirectorySite[]; knownAddresses: string[] }> {
  const links = await getWebrollLinks();
  const newSince = Date.now() - NEW_FOR_DAYS * 86_400_000;
  const byAddress = new Map<string, DirectorySite>();

  for (const link of links) {
    if (!link.url || /^broken link$/i.test(link.notes?.trim() ?? "")) continue;
    const address = displayUrl(link.url);
    let host = "";
    try {
      host = new URL(link.url).host;
    } catch {
      continue; // not a usable address
    }
    const added = toDay(link.date);
    const site: DirectorySite = {
      id: link.id,
      title: String(link.title).trim(),
      url: link.url.trim(),
      address,
      host,
      category: link.category,
      notes: link.notes?.trim() || undefined,
      tags: (link.tags ?? []).map(String),
      added,
      isNew: !!added && new Date(added).getTime() >= newSince,
    };
    const existing = byAddress.get(address);
    if (!existing || (!existing.notes && site.notes)) byAddress.set(address, site);
  }

  return {
    sites: [...byAddress.values()],
    // Every address ever listed, dead ones included, so a submission of one we have is caught.
    knownAddresses: [...new Set(links.map((link) => displayUrl(link.url || "")).filter(Boolean))],
  };
}
