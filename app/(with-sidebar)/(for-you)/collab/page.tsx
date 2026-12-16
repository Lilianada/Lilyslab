import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Collab",
  description:
    "Want to make something with Lilian Ada? What I'm open to collaborating on, from writing and personal websites to small web tools, and how to reach me.",
  alternates: { canonical: "/collab" },
  openGraph: {
    type: "website",
    url: "/collab",
    title: "Collab · Lily's Lab",
    description: "What Lilian Ada is open to collaborating on, and how to get in touch.",
    siteName: "Lily's Lab",
    // Setting openGraph here drops the site's default card, so name it again.
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Lily's Lab" }],
  },
};

const OPEN_TO = [
  {
    title: "Writing",
    body: "Guest essays, interviews, newsletter swaps and conversations about writing, creativity, digital gardens and the personal web.",
  },
  {
    title: "Personal websites",
    body: (
      <>
        Helping someone build or tend their own corner of the internet, or teaching it. I already keep a free course on{" "}
        <Link href="/resources/build-your-own-website" className="text-peach">building your own website</Link>.
      </>
    ),
  },
  {
    title: "Small web tools",
    body: (
      <>
        Simple, useful little apps like the ones in my <Link href="/projects" className="text-peach">projects</Link> and{" "}
        <Link href="/tools" className="text-peach">tools</Link>. Quiet things that do one job well.
      </>
    ),
  },
  {
    title: "IndieWeb things",
    body: (
      <>
        Webrings, link swaps, shared lists, community pages, anything that helps people find each other without an algorithm.
        See my <Link href="/manifesto" className="text-peach">manifesto</Link> for where I stand.
      </>
    ),
  },
];

export default function CollabPage() {
  return (
    <div className="max-w-2xl mx-auto sm:px-4 pt-16 pb-8">
      <header className="mb-8">
        <span className="text-2xl">✳︎</span>
        <h1 className="mb-2 text-2xl font-semibold">Collab</h1>
        <p className="text-sm text-muted-foreground">
          I like making things with other people. Here&apos;s what I&apos;m open to, and how to start.
        </p>
      </header>

      <section className="space-y-6 leading-relaxed">
        <h2 className="text-sm font-semibold">Things I&apos;d love to work on</h2>
        <ul className="space-y-5">
          {OPEN_TO.map((item) => (
            <li key={item.title}>
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 space-y-3 leading-relaxed">
        <h2 className="text-sm font-semibold">How to reach me</h2>
        <p className="text-muted-foreground">
          <a href="mailto:hello.lilysgarden@gmail.com?subject=Collab%3A%20" className="text-peach">Email me</a> with
          &ldquo;Collab:&rdquo; in the subject. Tell me who you are, what you have in mind, and a link to your site or work if
          you have one. A few sentences is plenty.
        </p>
        <p className="text-muted-foreground">
          For full-time roles, <a href="https://linkedin.com/in/lilianada" className="text-peach">LinkedIn</a> works too. My{" "}
          <Link href="/hello" className="text-peach">hello page</Link> has the rest of how I like to keep in touch.
        </p>
      </section>

      <p className="mt-10 text-sm text-muted-foreground">
        Not ready to collaborate but want to help? There are small ways to <Link href="/support" className="text-peach">support</Link>{" "}
        the garden.
      </p>
    </div>
  );
}
