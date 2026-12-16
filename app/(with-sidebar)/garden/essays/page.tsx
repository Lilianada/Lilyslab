import { Annoyed } from "lucide-react"
import { getAllEssays, getLockedEssays } from "@/lib/garden/essays"
import type { Essay } from "@/lib/garden/essays"
import { getGardenPosts } from "@/lib/garden/posts"
import { topicFor } from "@/lib/garden/topics"
import TagFilterClient, { type EssayListItem } from "./TagFilterClient"

export const metadata = {
  title: "Essays",
  description:
    "Essays by Lilian Ada on writing, creativity, digital gardens, the personal web and life: the longer, more finished pieces in her garden.",
  alternates: { canonical: "/garden/essays" },
}

export const revalidate = 3600 // Revalidate every hour

export default async function EssayPage() {
  let posts: EssayListItem[] = []
  let error: string | null = null

  try {
    // Only what the list needs, so essay text stays out of the browser bundle.
    // Locked essays (published: false) are listed but not readable, so none of their text is sent.
    // Topics come from all of a post's tags (the essay list only keeps three).
    const topics = new Map(getGardenPosts().map((post) => [post.href, post.topicId]))
    const toListItem = (essay: Essay, locked: boolean): EssayListItem => {
      const wordCount = locked ? 0 : essay.content.split(/\s+/).filter(Boolean).length
      return {
        slug: essay.slug,
        title: essay.title,
        createdAt: essay.createdAt,
        lastUpdated: essay.lastUpdated,
        excerpt: locked ? "" : essay.excerpt || "",
        tags: essay.tags || [],
        wordCount,
        readingTime: Math.max(1, Math.ceil(wordCount / 200)),
        locked,
        aiEdited: essay.aiEdited,
        topicId: topics.get(`/garden/essays/${essay.slug}`) ?? topicFor(essay.tags).id,
      }
    }
    // Most recently tended first: a garden shows what's growing, not what's newest.
    posts = [
      ...getAllEssays().map((essay) => toListItem(essay, false)),
      ...getLockedEssays().map((essay) => toListItem(essay, true)),
    ].sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime())
  } catch (err) {
    console.error("Error in EssayPage:", err)
    error = "These essays wouldn't load. Give it a moment and try again."
  }

  return (
    <div className="min-h-screen animate-fade-in">
      <div className="mx-auto w-full max-w-3xl pb-8 pt-16 sm:px-4">
        <header className="mb-8">
          <span className="text-2xl animate-spin">✳︎</span>
          <h1 className="text-2xl font-semibold mb-2">Essays</h1>
          <div className="flex flex-col text-xs text-muted-foreground page-meta">
            <div>Created: 2025-04-10</div>
            <div>Last updated: 2025-06-29</div>
            <div>Inspired by: The need to write more.</div>
          </div>
          <p className="text-sm text-muted-foreground mt-4">There's no limitation to what I write. I write for my future self. P.s locked notes are just drafts.</p>
        </header>

        {error ? (
          <div className="text-center py-8 border rounded-lg p-8">
            <h2 className="text-base font-semibold mb-2">A weed got in.</h2>
            <p className="text-muted-foreground mb-4 text-sm">{error}</p>
          </div>
        ) : posts.length > 0 ? (
          <TagFilterClient essays={posts} />
        ) : (
          <div className="text-center py-8 border rounded-lg p-8 grid place-items-center">
            <Annoyed size={16} />
            <h2 className="mt-2 text-base font-semibold mb-2">No Essays Found</h2>
            <p className="text-muted-foreground mb-4 text-sm">
              There are no essays available yet.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
