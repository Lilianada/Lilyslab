import { notFound } from "next/navigation";
import { Webmentions } from "@/components/garden/Webmentions";
import { AiEditedBadge, isAiEdited } from "@/components/garden/AiEditedBadge";
import { getEssayBySlug, getAllEssays } from "@/lib/garden/essays";
import { formatDate } from "@/lib/utils";
import { Metadata } from "next/types";
import fs from "fs";
import path from "path";
import matter from "gray-matter";
import Image from "next/image";
import Link from "next/link";
import { Rss } from "lucide-react";
import { PostConnections } from "@/components/garden/PostConnections";
import { PrevNext } from "@/components/layout/prev-next";
import { getNeighbours } from "@/lib/garden/posts";
import { JsonLd } from "@/components/structured-data";
import { postSeo } from "@/lib/garden/seo";
import { articleJsonLd, postMetadata } from "@/lib/seo";
import { Replies } from "@/components/comments/Replies";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { EssayMarkdownWrapper } from "./markdown-wrapper";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

// Pre-render every essay at build time so they're served from the CDN.
export function generateStaticParams() {
  return getAllEssays().map((essay) => ({ slug: essay.slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const essay = await getEssayBySlug(resolvedParams.slug);

  if (!essay) {
    return {
      title: "Essay Not Found",
    };
  }

  const seo = postSeo("essay", resolvedParams.slug);
  return seo ? postMetadata(seo) : { title: essay.title };
}

export default async function EssaySlugPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { slug } = resolvedParams;

  const essaysDir = path.join(process.cwd(), "Content/essays");
  const filePath = path.join(essaysDir, `${slug}.md`);

  // Check if the file exists
  if (!fs.existsSync(filePath)) {
    notFound();
  }

  // Read the markdown file
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data, content } = matter(raw);

  // Check if the post is published
  if (data.published !== true) {
    console.log(`Essay with slug '${slug}' found but not published.`); // Optional logging
    notFound(); // Return 404 if not explicitly published
  }

  return (
    <>
      <ScrollProgress
        color="bg-steelBlue"
        height={3}
        glow={true}
        glowColor="rgba(var(--steelBlue), 0.6)"
        glowIntensity="12px"
      />
      <div className="max-w-2xl w-full mx-auto animate-fade-in pt-10 sm:pt-16">
        <div>
          <header className="mt-4">
            <div className="flex flex-col gap-2 mb-8">
              <div className="block font-mono text-xs text-muted-foreground">
                <div>
                  Created: {data.createdAt ? formatDate(data.createdAt) : "N/A"}
                </div>
                <div>
                  Updated:{" "}
                  {data.lastUpdated ? formatDate(data.lastUpdated) : "✳︎✳︎✳︎"}
                </div>
                <div className="capitalize">
                  Type: {data.type || "seedling"}
                </div>
                {data.tags && data.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    Tags:
                    {data.tags.map((tag: string) => (
                      <span key={tag}>#{tag}</span>
                    ))}
                  </div>
                )}
                {isAiEdited(data) && <AiEditedBadge className="mt-2" />}
              </div>
            </div>
            <h1 className="text-2xl font-semibold">{data.title}</h1>
          </header>

          {data.coverImage && (
            <div className="mb-6 rounded-lg overflow-hidden w-full">
              <Image
                src={data.coverImage || "/placeholder.svg"}
                alt={data.title || "Article cover"}
                width={1200}
                height={630}
                className="w-full h-auto object-contain"
                priority
              />
            </div>
          )}
          <EssayMarkdownWrapper content={content} />
        </div>

        {/* Follow along without an algorithm deciding what you see. */}
        <aside className="mt-12 flex items-start gap-3 rounded-lg border border-border p-4 text-sm">
          <Rss className="mt-0.5 h-4 w-4 shrink-0 text-peach" aria-hidden="true" />
          <p className="text-muted-foreground">
            Liked this? <a href="/feed" className="text-foreground underline hover:text-peach">Follow by RSS</a> and new
            essays land in your feed reader, with no algorithm in between.{" "}
            <Link href="/rss" className="underline hover:text-peach">New to RSS?</Link>
          </p>
        </aside>

        <PrevNext {...getNeighbours(`/garden/essays/${slug}`)} />
        {/* <PostConnections href={`/garden/essays/${slug}`} /> */}
        {/* Search engine data (who wrote this and when). Invisible on the page. */}
        {(() => {
          const seo = postSeo("essay", slug);
          return seo ? <JsonLd data={articleJsonLd(seo)} /> : null;
        })()}
        <Webmentions path={`/garden/essays/${slug}`} />
        <Replies page={`essays/${slug}`} title={data.title || slug} />
      </div>
    </>
  );
}
