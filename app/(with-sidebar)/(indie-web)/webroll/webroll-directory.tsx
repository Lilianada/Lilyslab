"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowUpRight,
  Dices,
  LayoutGrid,
  List,
  Plus,
  Rss,
  Search,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { DirectorySite } from "@/lib/garden/webroll-directory";
import { WEBROLL_CATEGORIES, categoryInfo, displayUrl } from "@/lib/webroll-categories";

type Sort = "new" | "az" | "shuffle";
type View = "list" | "cards";

/** How many sites to draw at a time. More load as you scroll. */
const PAGE = 60;
/** The goal for the webroll's size, shown as a small progress bar. */
const GOAL = 1000;
const CREATED = "2025-06-19";

const formatDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const letterOf = (title: string) => {
  const first = title.trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
};

/** A shuffle that gives the same order for the same seed, so the list doesn't jump on every keystroke. */
function shuffled<T>(items: T[], seed: number): T[] {
  const list = [...items];
  let state = seed || 1;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function WebrollDirectory({ sites, knownAddresses }: { sites: DirectorySite[]; knownAddresses: string[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [tag, setTag] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("new");
  const [view, setView] = useState<View>("list");
  const [seed, setSeed] = useState(1);
  const [shown, setShown] = useState(PAGE);
  const searchRef = useRef<HTMLInputElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const urlRead = useRef(false);

  // Filters live in the address, so a search can be shared: /webroll?c=digital-gardens&q=notes
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") ?? "");
    const c = params.get("c");
    if (c && categoryInfo(c)) setCategory(c);
    setTag(params.get("tag"));
    const s = params.get("sort");
    if (s === "az" || s === "shuffle") setSort(s);
    if (s === "shuffle") setSeed(Math.floor(Math.random() * 1e9));
    if (params.get("view") === "cards") setView("cards");
    urlRead.current = true;
  }, []);

  useEffect(() => {
    if (!urlRead.current) return;
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (category !== "all") params.set("c", category);
    if (tag) params.set("tag", tag);
    if (sort !== "new") params.set("sort", sort);
    if (view !== "list") params.set("view", view);
    const search = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  }, [query, category, tag, sort, view]);

  // Press / anywhere to search.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "/" && !isTyping(event.target) && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const haystacks = useMemo(
    () =>
      new Map(
        sites.map((site) => [
          site.address,
          `${site.title} ${site.address} ${site.notes ?? ""} ${site.tags.join(" ")} ${categoryInfo(site.category)?.label ?? ""}`.toLowerCase(),
        ])
      ),
    [sites]
  );

  // Every word has to appear somewhere: in the name, address, note, tags or shelf.
  const words = useMemo(() => query.toLowerCase().replace(/#/g, " ").split(/\s+/).filter(Boolean), [query]);
  const matching = useMemo(
    () => sites.filter((site) => (!tag || site.tags.includes(tag)) && words.every((word) => haystacks.get(site.address)!.includes(word))),
    [sites, tag, words, haystacks]
  );

  // Shelf counts follow the search, so you can see where the matches are.
  const counts = useMemo(() => {
    const totals = new Map<string, number>();
    for (const site of matching) totals.set(site.category, (totals.get(site.category) ?? 0) + 1);
    return totals;
  }, [matching]);

  const results = useMemo(() => {
    const list = category === "all" ? matching : matching.filter((site) => site.category === category);
    if (sort === "shuffle") return shuffled(list, seed);
    if (sort === "az") return [...list].sort((a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" }));
    return [...list].sort((a, b) => b.added.localeCompare(a.added) || a.title.localeCompare(b.title));
  }, [matching, category, sort, seed]);

  useEffect(() => setShown(PAGE), [query, category, tag, sort]);

  // Draw the next batch as the end of the list comes into view.
  useEffect(() => {
    const sentinel = moreRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => entries[0]?.isIntersecting && setShown((count) => count + PAGE),
      { rootMargin: "600px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [results.length, shown]);

  const popularTags = useMemo(() => {
    const totals = new Map<string, number>();
    for (const site of sites) for (const t of site.tags) totals.set(t, (totals.get(t) ?? 0) + 1);
    return [...totals.entries()]
      .filter(([, count]) => count >= 4)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 16)
      .map(([name]) => name);
  }, [sites]);

  const newest = useMemo(
    () => [...sites].filter((site) => site.added).sort((a, b) => b.added.localeCompare(a.added)).slice(0, 6),
    [sites]
  );
  const recentCount = sites.filter((site) => site.isNew).length;
  const lastAdded = newest[0]?.added;
  const browsing = !words.length && category === "all" && !tag;
  const visible = results.slice(0, shown);
  const letters = useMemo(() => (sort === "az" ? [...new Set(results.map((site) => letterOf(site.title)))] : []), [results, sort]);

  const surprise = useCallback(() => {
    const pool = results.length ? results : sites;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) window.open(pick.url, "_blank", "noopener,noreferrer");
  }, [results, sites]);

  const scrollToSites = () => document.getElementById("sites")?.scrollIntoView({ behavior: "smooth", block: "start" });

  const pickTag = (name: string) => {
    setTag((current) => (current === name ? null : name));
    scrollToSites();
  };

  const jumpTo = (letter: string) => {
    const index = results.findIndex((site) => letterOf(site.title) === letter);
    if (index >= shown) setShown(index + PAGE);
    setTimeout(() => document.getElementById(`letter-${letter}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const clearAll = () => {
    setQuery("");
    setCategory("all");
    setTag(null);
  };

  const activeShelf = categoryInfo(category);

  return (
    <div className="mx-auto w-full max-w-5xl pb-8 pt-16 sm:px-4 font-mono animate-fade-in">
      {/* Header */}
      <header className="mb-10 grid gap-8 lg:grid-cols-[1fr_280px] lg:items-end">
        <div>
          <span className="text-2xl animate-spin inline-block">✳︎</span>
          <h1 className="mb-2 text-xl font-medium">Webroll</h1>
          <div className="flex flex-col text-xs text-muted-foreground">
            <div>Created: {formatDay(CREATED)}</div>
            {lastAdded && <div>Last planted: {formatDay(lastAdded)}</div>}
            <div>Kept by: Lily, by hand</div>
          </div>
          <p className="mt-5 max-w-xl font-sans text-sm leading-relaxed text-muted-foreground">
            A directory of the independent web: personal sites, digital gardens, wikis, tiny sites and other corners made by
            people, not algorithms. I find them, check them and add them one at a time. Pick a shelf, search for something
            you love, or let the dice choose.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={surprise}
              className="inline-flex items-center gap-2 rounded-md bg-codeRed px-3 py-2 font-medium text-white transition-transform hover:-rotate-1 hover:scale-[1.03] active:scale-95"
            >
              <Dices size={14} /> Surprise me
            </button>
            <a href="#submit" className="inline-flex items-center gap-2 rounded-md border px-3 py-2 transition-colors hover:bg-accent/60">
              <Plus size={14} /> Submit your site
            </a>
            <a
              href="/webroll/feed.xml"
              className="inline-flex items-center gap-2 rounded-md border px-3 py-2 transition-colors hover:bg-accent/60"
              title="New sites, in your feed reader"
            >
              <Rss size={14} className="text-peach" /> New sites by RSS
            </a>
          </div>
        </div>

        {/* The numbers, and how far it is to a thousand. */}
        <div className="rounded-lg border border-dashed p-4 text-xs">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat value={sites.length} label="sites" />
            <Stat value={WEBROLL_CATEGORIES.length} label="shelves" />
            <Stat value={recentCount} label="new" />
          </div>
          <div className="mt-4">
            <div className="mb-1.5 flex justify-between text-[10px] text-muted-foreground">
              <span>On the way to {GOAL.toLocaleString()}</span>
              <span>{Math.round((sites.length / GOAL) * 100)}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-accent">
              <div
                className="h-full rounded-full bg-gradient-to-r from-peach via-siteYellow to-siteGreen"
                style={{ width: `${Math.min(100, (sites.length / GOAL) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Know a site that belongs here? <a href="#submit" className="text-codeRed hover:italic">Send it in.</a>
            </p>
          </div>
        </div>
      </header>

      {/* Freshly planted */}
      {browsing && newest.length > 0 && (
        <section className="mb-10" aria-labelledby="fresh-heading">
          <div className="mb-3 flex items-center justify-between text-sm">
            <h2 id="fresh-heading" className="flex items-center gap-2 uppercase font-medium text-muted-foreground">
              <Sparkles size={14} className="text-codeRed" /> Freshly planted
            </h2>
            <a href="/webroll/feed.xml" className="flex items-center gap-1 text-xs text-codeRed hover:italic">
              FOLLOW <Rss size={12} />
            </a>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>li]:min-w-0">
            {newest.map((site) => (
              <li key={site.address}>
                <SiteCard site={site} onTag={pickTag} compact />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Search and shelves */}
      <div className="border-b border-dashed pb-3">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="webroll-search" className="sr-only">
            Search the webroll
          </label>
          <input
            ref={searchRef}
            id="webroll-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
                event.currentTarget.blur();
              }
            }}
            placeholder={`Search ${sites.length} sites by name, address, note or #tag`}
            enterKeyHint="search"
            autoComplete="off"
            className="w-full rounded-md border bg-card py-2.5 pl-9 pr-16 text-base outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-codeRed/60 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-codeRed"
            >
              <X size={14} />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">
              /
            </kbd>
          )}
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 text-xs scrollbar-none sm:flex-wrap sm:overflow-visible" role="group" aria-label="Shelves">
          <Chip active={category === "all"} onClick={() => setCategory("all")} count={matching.length}>
            All
          </Chip>
          {WEBROLL_CATEGORIES.map((shelf) => (
            <Chip
              key={shelf.id}
              active={category === shelf.id}
              onClick={() => setCategory(category === shelf.id ? "all" : shelf.id)}
              count={counts.get(shelf.id) ?? 0}
              color={shelf.color}
            >
              {shelf.label}
            </Chip>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
        <span className="uppercase">Tags:</span>
        {popularTags.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => pickTag(name)}
            aria-pressed={tag === name}
            className={cn("hover:text-codeRed hover:italic", tag === name && "text-codeRed underline underline-offset-4")}
          >
            #{name}
          </button>
        ))}
        {tag && !popularTags.includes(tag) && (
          <button type="button" onClick={() => setTag(null)} className="text-codeRed underline underline-offset-4">
            #{tag}
          </button>
        )}
      </div>

      {/* Results */}
      <section id="sites" className="mt-8 scroll-mt-20" aria-live="polite">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm uppercase font-medium text-muted-foreground">
              {activeShelf ? activeShelf.label : tag ? `#${tag}` : words.length ? "Results" : "Every site"}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {activeShelf ? `${activeShelf.blurb} · ` : ""}
              {results.length} {results.length === 1 ? "site" : "sites"}
              {(words.length > 0 || tag || category !== "all") && (
                <>
                  {" · "}
                  <button type="button" onClick={clearAll} className="text-codeRed hover:italic">
                    clear filters
                  </button>
                </>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <div className="flex rounded-md border p-0.5" role="group" aria-label="Sort">
              {(
                [
                  ["new", "Newest"],
                  ["az", "A–Z"],
                  ["shuffle", "Shuffle"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={sort === value}
                  onClick={() => {
                    if (value === "shuffle") setSeed(Math.floor(Math.random() * 1e9));
                    setSort(value);
                  }}
                  className={cn(
                    "flex items-center gap-1 rounded px-2.5 py-1 transition-colors",
                    sort === value ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {value === "shuffle" && <Shuffle size={11} />}
                  {label}
                </button>
              ))}
            </div>
            <div className="flex rounded-md border p-0.5" role="group" aria-label="Layout">
              <IconToggle active={view === "list"} onClick={() => setView("list")} label="List">
                <List size={14} />
              </IconToggle>
              <IconToggle active={view === "cards"} onClick={() => setView("cards")} label="Cards">
                <LayoutGrid size={14} />
              </IconToggle>
            </div>
          </div>
        </div>

        {letters.length > 1 && (
          <nav aria-label="Jump to letter" className="mb-4 flex flex-wrap gap-1 text-[11px]">
            {letters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => jumpTo(letter)}
                className="h-6 min-w-[1.5rem] rounded border px-1.5 text-muted-foreground hover:border-codeRed/60 hover:text-codeRed"
              >
                {letter}
              </button>
            ))}
          </nav>
        )}

        {results.length === 0 ? (
          <div className="rounded-lg border border-dashed p-10 text-center">
            <p className="text-sm">Nothing growing here yet.</p>
            <p className="mt-2 font-sans text-xs text-muted-foreground">
              Try fewer words, another shelf, or{" "}
              <button type="button" onClick={surprise} className="text-codeRed hover:italic">
                let the dice pick
              </button>
              . Know a site that fits? <a href="#submit" className="text-codeRed hover:italic">Submit it.</a>
            </p>
          </div>
        ) : view === "cards" ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 [&>li]:min-w-0">
            {visible.map((site, index) => (
              <li key={site.address} id={sort === "az" && letterOf(site.title) !== letterOf(visible[index - 1]?.title ?? "") ? `letter-${letterOf(site.title)}` : undefined} className="scroll-mt-20">
                <SiteCard site={site} onTag={pickTag} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="divide-y divide-dashed divide-border">
            {visible.map((site, index) => {
              const letter = letterOf(site.title);
              const startsLetter = sort === "az" && letter !== letterOf(visible[index - 1]?.title ?? "");
              return (
                <li key={site.address} id={startsLetter ? `letter-${letter}` : undefined} className="scroll-mt-20">
                  {startsLetter && <div className="pb-1 pt-5 text-xs font-semibold text-codeRed">{letter}</div>}
                  <SiteRow site={site} onTag={pickTag} />
                </li>
              );
            })}
          </ul>
        )}

        {shown < results.length && (
          <div ref={moreRef} className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setShown((count) => count + PAGE)}
              className="rounded-md border px-4 py-2 text-xs text-muted-foreground hover:text-foreground"
            >
              Show more ({results.length - shown} left)
            </button>
          </div>
        )}
      </section>

      <SubmitSite knownAddresses={knownAddresses} />

      <p className="mt-10 text-center font-sans text-xs text-muted-foreground">
        Found a dead link, or a site that&apos;s changed?{" "}
        <a href="mailto:hello.lilysgarden@gmail.com?subject=Webroll" className="text-codeRed hover:italic">
          Tell me
        </a>
        . More ways to wander: <Link href="/webrings" className="text-codeRed hover:italic">webrings</Link> and the{" "}
        <Link href="/manifesto" className="text-codeRed hover:italic">manifesto</Link>.
      </p>

      <div className="mt-12 flex justify-center">
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
          className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowUp size={12} aria-hidden="true" />
          Back to top
        </button>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="text-xl font-medium tabular-nums">{value.toLocaleString()}</div>
      <div className="text-[10px] uppercase text-muted-foreground">{label}</div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  count,
  color,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count: number;
  color?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 transition-colors",
        active ? "border-codeRed/70 bg-codeRed/10 text-codeRed" : "hover:bg-accent/60",
        !active && count === 0 && "opacity-40"
      )}
    >
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden="true" />}
      {children}
      <span className={cn("tabular-nums text-[10px]", active ? "text-codeRed/80" : "text-muted-foreground")}>{count}</span>
    </button>
  );
}

function IconToggle({ active, onClick, label, children }: { active: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn("rounded px-2 py-1 transition-colors", active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}
    >
      {children}
    </button>
  );
}

/** The site's own favicon, over its first letter on its shelf's colour in case there isn't one. */
function SiteIcon({ site, size = 32 }: { site: DirectorySite; size?: number }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const color = categoryInfo(site.category)?.color ?? "#9EAAFA";
  const letter = (site.title.match(/[a-z0-9]/i)?.[0] ?? "✳").toUpperCase();
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-md border border-border/60"
      style={{ width: size, height: size, background: `${color}22`, color }}
      aria-hidden="true"
    >
      <span className={cn("text-xs font-semibold transition-opacity", loaded && "opacity-0")}>{letter}</span>
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://${site.host}/favicon.ico`}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(event) => (event.currentTarget.naturalWidth > 1 ? setLoaded(true) : setFailed(true))}
          onError={() => setFailed(true)}
          className={cn("absolute inset-0 m-auto h-[56%] w-[56%] object-contain transition-opacity", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </span>
  );
}

function NewBadge() {
  return <span className="rounded-sm bg-codeRed/15 px-1 py-px text-[9px] font-semibold tracking-wider text-codeRed">NEW</span>;
}

function Tags({ site, onTag, limit = 3 }: { site: DirectorySite; onTag: (tag: string) => void; limit?: number }) {
  if (!site.tags.length) return null;
  return (
    <span className="relative z-10 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
      {site.tags.slice(0, limit).map((name) => (
        <button key={name} type="button" onClick={() => onTag(name)} className="hover:text-codeRed hover:italic">
          #{name}
        </button>
      ))}
    </span>
  );
}

/** One line in the list. The whole row opens the site; tags filter instead. */
function SiteRow({ site, onTag }: { site: DirectorySite; onTag: (tag: string) => void }) {
  const shelf = categoryInfo(site.category);
  return (
    <div className="group relative -mx-2 flex gap-3 rounded-md px-2 py-3 transition-colors hover:bg-accent/40">
      <SiteIcon site={site} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <a
            href={site.url}
            target="_blank"
            rel="noopener"
            className="text-sm after:absolute after:inset-0 after:content-[''] group-hover:italic group-hover:text-codeRed"
          >
            {site.title}
          </a>
          {site.isNew && <NewBadge />}
          <span className="truncate text-[11px] text-muted-foreground">{site.address}</span>
        </div>
        {site.notes && <p className="mt-0.5 line-clamp-2 font-sans text-xs text-muted-foreground">{site.notes}</p>}
        <div className="mt-1">
          <Tags site={site} onTag={onTag} />
        </div>
      </div>
      <div className="hidden shrink-0 flex-col items-end gap-1 text-[10px] text-muted-foreground sm:flex">
        {shelf && (
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: shelf.color }} aria-hidden="true" />
            {shelf.label}
          </span>
        )}
        {site.added && <span>{formatDay(site.added)}</span>}
      </div>
      <ArrowUpRight size={14} className="mt-0.5 shrink-0 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-codeRed" aria-hidden="true" />
    </div>
  );
}

function SiteCard({ site, onTag, compact = false }: { site: DirectorySite; onTag: (tag: string) => void; compact?: boolean }) {
  const shelf = categoryInfo(site.category);
  return (
    <div className="group relative flex h-full flex-col rounded-lg border bg-card/60 p-4 transition-all hover:-translate-y-0.5 hover:border-codeRed/40 hover:shadow-sm">
      <div className="flex items-start gap-3">
        <SiteIcon site={site} size={36} />
        <div className="min-w-0 flex-1">
          <a
            href={site.url}
            target="_blank"
            rel="noopener"
            className="block truncate text-sm after:absolute after:inset-0 after:content-[''] group-hover:italic group-hover:text-codeRed"
          >
            {site.title}
          </a>
          <span className="block truncate text-[11px] text-muted-foreground">{site.address}</span>
        </div>
        {site.isNew && <NewBadge />}
      </div>
      {site.notes && <p className={cn("mt-3 font-sans text-xs text-muted-foreground", compact ? "line-clamp-2" : "line-clamp-3")}>{site.notes}</p>}
      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <Tags site={site} onTag={onTag} limit={compact ? 2 : 3} />
        {shelf && (
          <span className="flex shrink-0 items-center gap-1.5 text-[10px] text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: shelf.color }} aria-hidden="true" />
            {compact && site.added ? formatDay(site.added) : shelf.label}
          </span>
        )}
      </div>
    </div>
  );
}

type SubmitState = "idle" | "sending" | "done" | "already" | "error";

function SubmitSite({ knownAddresses }: { knownAddresses: string[] }) {
  const known = useMemo(() => new Set(knownAddresses), [knownAddresses]);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>("personal-sites");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // stays empty for people
  const [state, setState] = useState<SubmitState>("idle");

  const normalized = /^https?:\/\//i.test(url.trim()) ? url.trim() : url.trim() ? `https://${url.trim()}` : "";
  const alreadyHere = !!normalized && known.has(displayUrl(normalized));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (alreadyHere) return setState("already");
    setState("sending");
    try {
      const response = await fetch("/api/webroll/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: normalized, title, category, notes: notes.trim() || undefined, website }),
      });
      if (!response.ok) throw new Error(String(response.status));
      setState("done");
      setUrl("");
      setTitle("");
      setNotes("");
    } catch {
      setState("error");
    }
  };

  const field =
    "w-full rounded-md border bg-background px-3 py-2 text-base outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-codeRed/60 sm:text-sm";

  return (
    <section id="submit" className="mt-16 scroll-mt-24 rounded-xl border border-dashed p-5 sm:p-8" aria-labelledby="submit-heading">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <h2 id="submit-heading" className="flex items-center gap-2 font-medium">
            <span className="text-codeRed">✳︎</span> Plant a site
          </h2>
          <p className="mt-3 font-sans text-sm leading-relaxed text-muted-foreground">
            Have a site, or love someone else&apos;s? Send it in. Yours, a friend&apos;s or one you stumbled on are all welcome.
            I visit every submission myself before it goes up.
          </p>
          <ul className="mt-4 space-y-2 font-sans text-xs text-muted-foreground">
            <li>✓ Made by a person or a small group, not a company or a content farm</li>
            <li>✓ Has something of its own: writing, notes, art, projects or links</li>
            <li>✓ Loads, works, and isn&apos;t mostly ads</li>
          </ul>
        </div>

        {state === "done" ? (
          <div className="flex flex-col items-start justify-center gap-3 rounded-lg bg-accent/40 p-6">
            <span className="text-2xl">🌱</span>
            <p className="text-sm">Planted in the queue. Thank you!</p>
            <p className="font-sans text-xs text-muted-foreground">
              I&apos;ll have a look soon. Follow <a href="/webroll/feed.xml" className="text-codeRed hover:italic">new sites by RSS</a> to
              see when it goes up.
            </p>
            <button type="button" onClick={() => setState("idle")} className="text-xs text-codeRed hover:italic">
              Send another →
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-4 text-xs">
            <label className="grid gap-1.5">
              <span className="text-muted-foreground">Address</span>
              <input
                type="text"
                inputMode="url"
                required
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  if (state !== "sending") setState("idle");
                }}
                placeholder="yoursite.com"
                autoComplete="url"
                className={field}
              />
              {alreadyHere && (
                <span className="text-codeRed">
                  That one&apos;s already in the webroll. ✳︎{" "}
                  <span className="text-muted-foreground">If it&apos;s moved or changed, email me instead.</span>
                </span>
              )}
            </label>
            <label className="grid gap-1.5">
              <span className="text-muted-foreground">Name</span>
              <input required maxLength={200} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What it's called" className={field} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-muted-foreground">Shelf</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)} className={field}>
                {WEBROLL_CATEGORIES.map((shelf) => (
                  <option key={shelf.id} value={shelf.id}>
                    {shelf.label}: {shelf.blurb}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5">
              <span className="flex justify-between text-muted-foreground">
                <span>One line about it (optional)</span>
                <span className="tabular-nums">{notes.length}/280</span>
              </span>
              <textarea
                rows={2}
                maxLength={280}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="What will people find there?"
                className={cn(field, "resize-none")}
              />
            </label>
            {/* A trap for bots. People never see it. */}
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <label>
                Leave this empty
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={state === "sending" || alreadyHere}
                className="rounded-md bg-codeRed px-4 py-2 font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {state === "sending" ? "Sending…" : "Submit site"}
              </button>
              {state === "error" && <span className="text-codeRed">That didn&apos;t go through. Check the address and try again.</span>}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
