import type { Metadata } from "next";
import Link from "next/link";
import { Rss } from "lucide-react";

export const metadata: Metadata = {
  title: "Support",
  description: "Small ways to support Lily's Lab: follow by RSS, share a post, link to it from your own site, or say hello.",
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
        <h1 className="mb-2 text-xl font-medium">Support</h1>
        <p className="text-sm text-muted-foreground">
          This garden has no ads and no paywall. If you enjoy it, here are a few small ways to help it grow.
        </p>
      </header>

      <ol className="space-y-6 leading-relaxed">
        {WAYS.map((way, index) => (
          <li key={way.title} className="flex gap-4">
            <span className="font-mono text-xs text-muted-foreground pt-1 w-5 shrink-0">0{index + 1}</span>
            <div>
              <h2 className="font-medium">{way.title}</h2>
              <p className="text-muted-foreground">{way.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <a
        href="/feed"
        className="mt-10 inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm hover:bg-accent/50 transition-colors"
      >
        <Rss className="h-4 w-4 text-peach" />
        Subscribe via RSS
      </a>

      <p className="mt-10 text-sm text-muted-foreground">Thank you for being here. Truly.</p>
    </div>
  );
}
