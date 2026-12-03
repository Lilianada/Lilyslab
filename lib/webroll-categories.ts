/**
 * The webroll's shelves, in the order they're shown. Safe to import in the browser.
 * `id` matches the category the loader gives each link (see lib/garden/webroll.ts).
 */
export const WEBROLL_CATEGORIES = [
  { id: "personal-sites", label: "Personal Sites", blurb: "Homes on the web, kept by one person", color: "#F29874" },
  { id: "digital-gardens", label: "Digital Gardens", blurb: "Notes that grow in public", color: "#88BF94" },
  { id: "personal-wikis", label: "Personal Wikis", blurb: "Linked notebooks and second brains", color: "#9EAAFA" },
  { id: "portfolios", label: "Portfolios", blurb: "Designers, developers and makers", color: "#E8ADB1" },
  { id: "web-directories", label: "Web Directories", blurb: "More places to find more sites", color: "#FAE680" },
  { id: "512kb", label: "512kb Websites", blurb: "Whole websites under 512kb", color: "#CCA7ED" },
  { id: "misc", label: "Miscellaneous", blurb: "Tools, toys and curiosities", color: "#6C95CF" },
] as const;

export type WebrollCategoryId = (typeof WEBROLL_CATEGORIES)[number]["id"];

export const WEBROLL_CATEGORY_IDS = WEBROLL_CATEGORIES.map((category) => category.id) as WebrollCategoryId[];

export const categoryInfo = (id: string) => WEBROLL_CATEGORIES.find((category) => category.id === id);

/** "https://www.Example.com/notes/" → "example.com/notes", for showing and for spotting duplicates. */
export const displayUrl = (url: string) =>
  url
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "")
    .toLowerCase();
