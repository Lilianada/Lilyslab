/**
 * Bookmark order: by the day they were added, and for bookmarks added on the
 * same day, by id number (article-202 was added after article-201).
 * Ids only count within a category; "website-042" and "article-202" can't be compared.
 */
const idNumber = (id: string | undefined) => {
  const match = id?.match(/^(.*?)-(\d+)$/);
  return match ? { prefix: match[1], n: Number(match[2]) } : null;
};

export function newestFirst(a: { id?: string; date?: unknown }, b: { id?: string; date?: unknown }): number {
  const time = (value: unknown) => {
    const t = new Date(value as string).getTime();
    return isNaN(t) ? 0 : t;
  };
  const byDate = time(b.date) - time(a.date);
  if (byDate !== 0) return byDate;
  const idA = idNumber(a.id);
  const idB = idNumber(b.id);
  return idA && idB && idA.prefix === idB.prefix ? idB.n - idA.n : 0;
}
