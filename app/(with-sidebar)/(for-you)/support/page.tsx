import type { Metadata } from "next";
import Link from "next/link";
import { HandHeart, Rss } from "lucide-react";

/** Where "Leave a contribution" goes: my Selar "Show Love" page, which takes local and international cards. */
const CONTRIBUTION_URL = "https://selar.com/showlove/lilysgarden";

export const metadata: Metadata = {
  title: "Support",
  description:
    "Ways to support Lily's Lab: leave a contribution towards its upkeep, follow by RSS, share a post, link to it from your own site, or say hello.",
  alternates: { canonical: "/support" },
};

const WAYS = [
  {
    title: "Follow by RSS",
    body: (
      <>
        The best thing you can do. Add <Link href="/rss" className="text-peach">the feed</Link> to your reader and new
        posts reach you with no algorithm in between.
      </>
    ),
  },
  {
    title: "Share something you liked",
    body: <>Send an essay or a little tool to one person who&apos;d enjoy it. That&apos;s how most people find this place.</>,
  },
  {
    title: "Link to it from your site",
    body: (
      <>
        Mention a post on your own website and it shows up under that post as a webmention. Add me to your blogroll and I&apos;ll
        probably add you to my <Link href="/webroll" className="text-peach">webroll</Link>.
      </>
    ),
  },
  {
    title: "Say hello",
    body: (
      <>
        Sign the <Link href="/guestbook" className="text-peach">guestbook</Link>, ask me{" "}
        <Link href="/ask-me-anything" className="text-peach">anything</Link>, or{" "}
        <a href="mailto:hello.lilysgarden@gmail.com" className="text-peach">email me</a>. Notes from readers keep me writing.
      </>
    ),
  },
  {
    title: "Make something together",
    body: (
      <>
        If you&apos;d like to work on something with me, the <Link href="/collab" className="text-peach">collab page</Link>{" "}
        says what I&apos;m open to.
      </>
    ),
  },
];

export default function SupportPage() {
  return (
    <div className="max-w-2xl mx-auto sm:px-4 pt-16 pb-8">
      <header className="mb-8">
        <span className="text-2xl">✳︎</span>
        <h1 className="mb-2 text-2xl font-semibold">Support</h1>
        <p className="text-sm text-muted-foreground">
          This garden has no ads and no paywall. If you enjoy it, here are a few small ways to help it grow.
        </p>
      </header>

      <section className="mb-12 rounded-lg border bg-card/60 p-5 sm:p-6" aria-labelledby="support-the-lab">
        <h2 id="support-the-lab" className="mb-3 flex items-center gap-2 font-semibold">
          <HandHeart className="h-4 w-4 text-peach" aria-hidden="true" />
          Support the Lab
        </h2>
        <div className="space-y-3 text-muted-foreground">
          <p>
            Running a personal website takes time, curiosity and a few practical expenses. If you&apos;d like to support the
            Lab, you can leave a contribution towards its upkeep, hosting, experiments and future projects.
          </p>
          <p>
            There&apos;s no obligation, of course. Reading, sharing a link, leaving a note or simply stopping by again is
            support in its own way.
          </p>
        </div>
        <a
          href={CONTRIBUTION_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 rounded-md bg-peach px-4 py-2 text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90"
        >
          Leave a contribution
        </a>
      </section>

      <ol className="space-y-6 leading-relaxed">
        {WAYS.map((way, index) => (
          <li key={way.title} className="flex gap-4">
            <span className="font-sans text-xs text-muted-foreground pt-1 w-5 shrink-0">0{index + 1}</span>
            <div>
              <h2 className="font-semibold">{way.title}</h2>
              <p className="text-muted-foreground">{way.body}</p>
            </div>
          </li>
        ))}
      </ol>

      {/* <a
        href="/feed"
        className="mt-10 inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm hover:bg-accent/50 transition-colors"
      >
        <Rss className="h-4 w-4 text-peach" />
        Subscribe via RSS
      </a> */}

      <p className="mt-10 text-sm text-muted-foreground">Thank you for being here. Truly.</p>
    </div>
  );
}
