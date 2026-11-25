"use client";
import { newestFirst } from "@/lib/garden/bookmark-order";
import React, { useState } from "react";
import type { Bookmark } from "@/lib/garden/bookmarks";
import { BookmarkItem } from "@/components/digital-garden/bookmark/BookmarkItem";
import { ArrowUpDown } from "lucide-react";
import { ExpandingSearch } from "@/components/ExpandingSearch";

interface Props {
  bookmarks: Bookmark[];
}

/** Every word has to appear somewhere in the title, address or tags. */
function matchesSearch(bookmark: Bookmark, query: string) {
  const words = query.toLowerCase().replace(/#/g, " ").split(/\s+/).filter(Boolean);
  const address = bookmark.link.replace(/^https?:\/\/(www\.)?/, "");
  const searchable = `${bookmark.title} ${address} ${bookmark.tags.join(" ")}`.toLowerCase();
  return words.every((word) => searchable.includes(word));
}

export default function TagFilterClient({ bookmarks }: Props) {
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Bookmark['type'] | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [searchQuery, setSearchQuery] = useState("");

  // Count bookmarks per tag
  const tagCounts: Record<string, number> = {};
  bookmarks.forEach((b) => {
    b.tags.forEach((tag) => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  
  // Sort tags by count (most used first)
  const popularTags = Object.entries(tagCounts)
    .sort(([, countA], [, countB]) => countB - countA)
    .map(([tag]) => tag);
  
  // Get top tags (tags with at least 2 occurrences or the top 10, whichever is more)
  const topTags = popularTags.filter(tag => tagCounts[tag] >= 2).slice(0, 12);
  
  // All tags sorted alphabetically for expanded view
  const allTags = Object.keys(tagCounts).sort();
  
  // Count bookmarks per category
  const categoryCounts: Record<string, number> = {
    article: 0,
    website: 0,
    video: 0,
    misc: 0
  };
  bookmarks.forEach((b) => {
    categoryCounts[b.type] = (categoryCounts[b.type] || 0) + 1;
  });
  
  // Available categories (only show categories that have bookmarks)
  // const categories = Object.keys(categoryCounts).filter(
  //   cat => categoryCounts[cat] > 0
  // ) as Bookmark['type'][];

  React.useEffect(() => {
    const timeout = setTimeout(() => setIsLoaded(true), 400);
    return () => clearTimeout(timeout);
  }, []);
  // Sort bookmarks based on selected order
  const sortedBookmarks = [...bookmarks].sort((a, b) => {
    // Newest first by day added, then by id for bookmarks added the same day.
    const order = newestFirst({ id: a.id, date: a.created }, { id: b.id, date: b.created });
    return sortOrder === 'newest' ? order : -order;
  });
  
  // Apply tag, category and search filtering
  const filteredBookmarks = sortedBookmarks.filter(bookmark => {
    const matchesTag = !selectedTag || bookmark.tags.includes(selectedTag);
    const matchesCategory = !selectedCategory || bookmark.type === selectedCategory;
    return matchesTag && matchesCategory && matchesSearch(bookmark, searchQuery);
  });

  return (
    <div className={`transition-opacity duration-500 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}>
      {!isLoaded ? (
        <div className="w-full min-h-[200px] flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-muted-foreground" />
        </div>
      ) : (
        <>
          <div className="my-8">
            {/* Category filter */}
            <div className="mb-4">
              <h3 className="mb-2 text-sm font-medium flex items-center gap-2">
                Categories
                <span className="text-xs text-muted-foreground font-normal">(click to filter)</span>
              </h3>
              <div className="flex flex-wrap gap-4 font-mono text-xs">
                <button
                  className={`flex items-center hover:opacity-80 hover:translate-x-0.5 transition-all cursor-pointer ${
                    selectedCategory === null ? "font-medium text-primary" : ""
                  }`}
                  onClick={() => setSelectedCategory(null)}
                >
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-mint border border-gray-300"></span>
                  All <span className="ml-1 text-muted-foreground">({bookmarks.length})</span>
                </button>
                
                <button
                  className={`flex items-center hover:opacity-80 hover:translate-x-0.5 transition-all cursor-pointer ${
                    selectedCategory === "article" ? "font-medium text-primary" : ""
                  }`}
                  onClick={() => setSelectedCategory("article")}
                >
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-lavender border border-gray-300"></span>
                  Article <span className="ml-1 text-muted-foreground">({categoryCounts.article})</span>
                </button>
                
                <button
                  className={`flex items-center hover:opacity-80 hover:translate-x-0.5 transition-all cursor-pointer ${
                    selectedCategory === "website" ? "font-medium text-primary" : ""
                  }`}
                  onClick={() => setSelectedCategory("website")}
                >
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-peach border border-gray-300"></span>
                  Website <span className="ml-1 text-muted-foreground">({categoryCounts.website})</span>
                </button>
                
                <button
                  className={`flex items-center hover:opacity-80 hover:translate-x-0.5 transition-all cursor-pointer ${
                    selectedCategory === "video" ? "font-medium text-primary" : ""
                  }`}
                  onClick={() => setSelectedCategory("video")}
                >
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-steelBlue border border-gray-300"></span>
                  Video <span className="ml-1 text-muted-foreground">({categoryCounts.video})</span>
                </button>
                
                <button
                  className={`flex items-center hover:opacity-80 hover:translate-x-0.5 transition-all cursor-pointer ${
                    selectedCategory === "misc" ? "font-medium text-primary" : ""
                  }`}
                  onClick={() => setSelectedCategory("misc")}
                >
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-siteYellow border border-gray-300"></span>
                  Misc <span className="ml-1 text-muted-foreground">({categoryCounts.misc})</span>
                </button>
              </div>
            </div>
            
            {/* Tag filter */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium flex items-center gap-2">
                  Tags
                  <span className="text-xs text-muted-foreground font-normal">(click to filter)</span>
                </h3>
                <button 
                  onClick={() => setShowAllTags(!showAllTags)} 
                  className="text-xs flex items-center gap-1 text-primary hover:opacity-80 transition-all font-mono"
                >
                  {showAllTags ? (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-minus"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                      Show Popular Tags
                    </>
                  ) : (
                    <>
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-plus"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                      View All Tags ({allTags.length})
                    </>
                  )}
                </button>
              </div>
              <div className="flex flex-wrap gap-2 transition-all duration-300">
                <button
                  className={`px-3 py-1 rounded-full font-mono text-xs border transition-all ${selectedTag === null
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-muted border-border text-muted-foreground hover:bg-accent"
                    }`}
                  onClick={() => setSelectedTag(null)}
                >
                  All Tags ({allTags.length})
                </button>
                
                {/* Show either popular tags or all tags based on state */}
                {(showAllTags ? allTags : topTags).map((tag) => (
                  <button
                    key={tag}
                    className={`px-3 py-1 rounded-full font-mono text-xs border transition-all ${
                      selectedTag === tag
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-muted border-border text-muted-foreground hover:bg-accent"
                    }`}
                    onClick={() => setSelectedTag(tag)}
                  >
                    #{tag} <span className="opacity-80">({tagCounts[tag]})</span>
                  </button>
                ))}
                
                {!showAllTags && allTags.length > topTags.length && (
                  <div className="flex items-center">
                    <span className="text-xs text-muted-foreground px-3 py-1 rounded-full bg-muted border border-border">+{allTags.length - topTags.length} more tags</span>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Results count */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 break-words text-sm text-muted-foreground" aria-live="polite">
              Showing {filteredBookmarks.length} of {bookmarks.length} bookmarks
              {selectedCategory && ` in category ${selectedCategory}`}
              {selectedTag && ` with tag #${selectedTag}`}
              {searchQuery.trim() && ` matching "${searchQuery.trim()}"`}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <ExpandingSearch value={searchQuery} onChange={setSearchQuery} label="Search bookmarks" />
              <button
                onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
                className="flex items-center gap-2 px-3 py-1 text-xs font-mono bg-muted border border-border rounded-full hover:bg-accent transition-all"
                title={`Sort by ${sortOrder === 'newest' ? 'oldest' : 'newest'} first`}
              >
                <ArrowUpDown size={12} />
                {sortOrder === 'newest' ? 'Newest' : 'Oldest'}
              </button>
            </div>
          </div>

          {/* Bookmark list */}
          {filteredBookmarks.length > 0 ? (
            <ul className="mt-6 space-y-2">
              {filteredBookmarks.map((bookmark) => (
                <li key={bookmark.id || bookmark.link}>
                  <BookmarkItem bookmark={bookmark} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">No bookmarks found. Try a different word or filter.</p>
          )}
        </>
      )}
    </div>
  );
}
