import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Smile } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { getHomeFeed, type FeedItem } from "@/lib/garden-index";
import AnimatedLogo from "@/components/comps/AnimatedLogo";
import { MusicPlayerWidget } from "@/components/audio/music-player-widget";
import { HomeSearch } from "@/components/home/HomeSearch";
import { WanderButton } from "@/components/fun/WanderButton";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const formatShortDate = (dateString: string) => {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getUTCFullYear()}`;
};

const FeedDate = ({ date }: { date: string }) => (
  <span className="text-[10px] text-foreground whitespace-nowrap">
    <span className="inline sm:hidden">{formatShortDate(date)}</span>
    <span className="hidden sm:inline">{formatDate(date)}</span>
  </span>
);

const FeedSection = ({
  heading,
  href,
  children,
}: {
  heading: string;
  href: string;
  children: React.ReactNode;
}) => (
  <div className="mb-8">
    <div className="flex justify-between text-sm items-center">
      <h3 className="uppercase font-semibold text-foreground mb-2">{heading}</h3>
      <Link href={href} className="flex items-center hover:italic text-codeRed">
        ALL <ArrowRight size={14} className="ml-1" />
      </Link>
    </div>
    <div className="space-y-1 border-l pl-4 py-2">{children}</div>
  </div>
);

const FeedList = ({ items, empty, external }: { items: FeedItem[]; empty: string; external?: boolean }) =>
  items.length > 0 ? (
    <>
      {items.map((item) => (
        <div key={item.id} className="flex justify-between items-center gap-3 py-1">
          {external ? (
            <a href={item.path} target="_blank" rel="noopener noreferrer" title={item.title} className="min-w-0 truncate hover:italic hover:text-codeRed text-sm">
              {item.title}
            </a>
          ) : (
            <Link href={item.path} title={item.title} className="min-w-0 truncate hover:italic hover:text-codeRed text-sm">
              {item.title}
            </Link>
          )}
          <FeedDate date={item.date} />
        </div>
      ))}
    </>
  ) : (
    <p className="py-2 text-sm text-foreground">{empty}</p>
  );

const HOMEPAGE_CREATED = "2025-04-10";
/**
 * The last time the homepage itself changed: its intro, layout or garden beds.
 * Set by hand from the changelog, because nothing automatic can tell a real
 * update apart from new posts in Recently Tended or a code tidy-up.
 * Last real update: Daily Logs locked in the garden beds (changelog 075).
 */
const HOMEPAGE_LAST_UPDATED = "2026-12-16";
/** Same day: then "Last updated" would only repeat "Created", so it's left out. */
const sameDay = (a: string, b: string) => a === b;

export default async function HomePage() {
  const { essays, notes, bookmarks, microBlogs } = await getHomeFeed();
  const lastUpdated = formatDate(HOMEPAGE_LAST_UPDATED);

  return (
    <div className="mx-auto w-full max-w-2xl py-10 font-sans">
      <div className="flex flex-col text-xs text-foreground mb-6 page-meta">
        <div className="w-20 h-20 mb-6">
          <AnimatedLogo />
        </div>
        <div>Created: {formatDate(HOMEPAGE_CREATED)}</div>
        {!sameDay(lastUpdated, formatDate(HOMEPAGE_CREATED)) && (
          <div>Last updated: {lastUpdated}</div>
        )}
      </div>

      <div>
          <h1 className="text-2xl font-semibold">Lily's Garden</h1>
          <div className="flex flex-col text-sm text-foreground">
            <div className="mt-3 space-y-2 ">
              <div className="flex items-center">
                <p className="text-sm mr-2 font-sans">
                  {" "}
                  Hi there wanderer, I'm Lily.{" "}
                </p>{" "}
                <Smile size={14} className="inline-block" />
              </div>
              <p className="text-sm font-sans">
                Welcome to my{" "}
                <Link
                  href="/garden/essays/digital-garden"
                  className="text-codeRed"
                >
                  digital garden
                </Link>{" "}
                and{" "}
                <Link href="/minispace" className="text-codeRed">
                  minispace
                </Link>{" "}
                on the internet where I post about all my little interests,
                ideas, resources, hobbies and life work. I'm super excited to
                have had you wander into my website. There's literally no limit
                to what I can do here.
              </p>
              <p className="text-sm font-sans">
                I'm currently looking for funding, contract work, or employment.{" "}
                <Link href="/hello" className="text-codeRed">
                  Reach out
                </Link>{" "}
                if you'd like to work together or know of something I'd be a
                good fit for. Here's my career{" "}
                <Link href="/bucket-list" className="text-codeRed">
                  bucket list
                </Link>{" "}
                just to give you an idea of what I'm aiming for.
              </p>
              <p className="text-sm font-sans">
                Before you go, you should first learn a little{" "}
                <Link href="/about" className="text-codeRed">
                  about me
                </Link>
                , and find out what I'm doing{" "}
                <Link href="/now" className="text-codeRed">
                  now
                </Link>
                . You can also check to see what I'll like to do{" "}
                <Link href="/someday" className="text-codeRed">
                  someday
                </Link>
                . Be sure to leave your footprint by signing my{" "}
                <Link href="/guestbook" className="text-codeRed">
                  guestbook
                </Link>
                .
              </p>
              <div className="py-2">
                <MusicPlayerWidget
                  imageUrl="/images/lily_flower.jpeg"
                  title="Welcome to my digital garden and personal playground!"
                  artist="Recorded by Lily"
                />
              </div>
            </div>
          </div>
        </div>

        {/* One column: what I've been tending sits right under the intro and the player. */}
        <div className="mt-12">
          <h2 className="mb-6 text-xl font-semibold">Recently Tended</h2>
          <HomeSearch />

          <FeedSection heading="Essays" href="/garden/essays">
            <FeedList items={essays} empty="No essays found" />
          </FeedSection>

          <FeedSection heading="Notes" href="/garden/notes">
            <FeedList items={notes} empty="No notes found" />
          </FeedSection>

          <FeedSection heading="Bookmarks" href="/garden/bookmarks">
            <FeedList items={bookmarks} empty="No bookmarks found" external />
          </FeedSection>

          <FeedSection heading="MicroBlog" href="/garden/micro-blog">
            {microBlogs.length > 0 ? (
              microBlogs.map((blog) => (
                <div key={blog.id} className="py-1">
                  <div className="text-sm line-clamp-2">{blog.content}</div>
                  <FeedDate date={blog.date} />
                </div>
              ))
            ) : (
              <p className="py-2 text-sm text-foreground">
                No microblogs found
              </p>
            )}
          </FeedSection>
        </div>
    </div>
  );
}
