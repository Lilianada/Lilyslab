import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { ScrollProgress } from "@/components/ui/scroll-progress";
import { MarkdownRenderer } from "@/components/markdown";
import { formatDate } from "@/lib/utils";

// The page's words live in Content/about/index.md. Edit that file, not this one.
function getAbout() {
  const file = fs.readFileSync(path.join(process.cwd(), "Content", "about", "index.md"), "utf8");
  const { data, content } = matter(file);
  return { data, content };
}

export default function AboutPage() {
  const { data, content } = getAbout();

  return (
    <>
      <ScrollProgress
        color="bg-lavender"
        height={3}
        glow={true}
        glowColor="rgba(var(--lavender), 0.6)"
        glowIntensity="12px"
      />
      <div className="max-w-2xl w-full mx-auto sm:px-4 pt-16 pb-8 animate-fade-in">
        <header className="mb-8">
          <span className="text-2xl animate-spin">✳︎</span>
          <h1 className="mb-2 text-2xl font-semibold">{data.title || "About Me"}</h1>
          <div className="flex flex-col text-xs text-muted-foreground page-meta">
            {data.createdAt && <div>Created: {formatDate(data.createdAt)}</div>}
            {data.lastUpdated && <div>Last updated: {formatDate(data.lastUpdated)}</div>}
            {data.inspiredBy && (
              <div>
                Inspired by:{" "}
                {data.inspiredByUrl ? (
                  <a href={data.inspiredByUrl} target="_blank" rel="noopener noreferrer" className="text-lavender hover:underline">
                    {data.inspiredBy}
                  </a>
                ) : (
                  data.inspiredBy
                )}
              </div>
            )}
          </div>
        </header>

        {data.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={data.image}
            alt={data.imageAlt || ""}
            className="mb-8 h-[450px] w-full rounded-lg object-cover shadow-md"
          />
        )}

        <MarkdownRenderer
          content={content}
          className="[&_p]:my-0 [&_p]:mb-3 [&_p]:text-[14px] [&_p]:leading-relaxed [&_li]:text-[14px] [&_li]:leading-relaxed [&_ul]:my-2 [&_h4]:text-[16px] [&_h4]:tracking-tight [&_h4]:mb-2 [&_h4]:mt-8 [&_h4]:text-lavender [&_li]:my-0.5 [&_a]:text-lavender [&_a]:hover:underline"
        />
      </div>
    </>
  );
}
