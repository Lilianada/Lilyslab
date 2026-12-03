import Link from "next/link";
import { Github, Instagram, Linkedin, Mail, Twitter } from "lucide-react";

function formatBuildTimeUTC(buildTime: string) {
  const date = new Date(buildTime);
  if (Number.isNaN(date.getTime())) return buildTime;

  const month = date.toLocaleString("en-US", {
    month: "long",
    timeZone: "UTC",
  });
  const day = date.getUTCDate();
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");

  return `${month} ${day}, ${year} at ${hours}:${minutes} UTC`;
}

const FOOTER_LINKS = [
  { href: "/webrings", label: "Webrings" },
  { href: "/guestbook", label: "Guestbook" },
  { href: "/colophon", label: "Colophon" },
  { href: "/sitemap", label: "Sitemap" },
  { href: "/changelog", label: "Changelog" },
  { href: "/collab", label: "Collab" },
  { href: "/support", label: "Support" },
];

export function Footer() {
  const buildTime = process.env.NEXT_PUBLIC_BUILD_TIME;

  const formattedDate = buildTime ? formatBuildTimeUTC(buildTime) : null;

  return (
    <footer className="mt-auto w-full font-nitti">
      <div className="mt-12 bg-card border-border text-gray-800 dark:text-gray-200 pt-6 pb-24 px-4 sm:pb-6 sm:px-6">
        <div className="sm:container mx-auto text-center">
          <div className="space-y-3">
            <nav aria-label="Footer" className="text-xs">
              <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 sm:gap-x-0">
                {FOOTER_LINKS.map(({ href, label }, index) => (
                  <li key={href} className="flex items-center">
                    {/* Dots only on wider screens, so a wrapped line never starts with one. */}
                    {index > 0 && <span className="mx-2 hidden sm:inline" aria-hidden="true">•</span>}
                    <Link href={href} className="hover:text-zinc-400 underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="text-xs">
              <a href="/feed" className="hover:text-zinc-400 underline">
                Subscribe via RSS
              </a>
              <span className="block text-muted-foreground sm:inline">
                <span className="hidden sm:inline"> · </span>
                get new posts in your reader (
                <Link href="/rss" className="hover:text-zinc-400 underline">what&apos;s RSS?</Link>)
              </span>
            </div>

            {formattedDate && (
              <div className="text-xs text-muted-foreground">
                Last updated on {formattedDate}
              </div>
            )}

            <div className="text-xs">
              © 2025–{new Date().getFullYear()}{" "}
              <a
                href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
                className="hover:text-primary"
              >
                CC BY-NC-SA 4.0 license.
              </a>
            </div>

            <div className="flex justify-center space-x-4">
              <a
                href="mailto:hello.lilysgarden@gmail.com"
                aria-label="Email"
                className="hover:text-zinc-400"
              >
                <Mail className="h-3 w-3" />
              </a>

              <a
                href="https://github.com/lilianada"
                aria-label="GitHub"
                className="hover:text-zinc-400"
              >
                <Github className="h-3 w-3" />
              </a>

              <a
                href="https://www.linkedin.com/in/lilianada/"
                aria-label="LinkedIn"
                className="hover:text-zinc-400"
              >
                <Linkedin className="h-3 w-3" />
              </a>

              <a
                href="https://twitter.com/lilian_ada_"
                aria-label="Twitter"
                className="hover:text-zinc-400"
              >
                <Twitter className="h-3 w-3" />
              </a>

              <a
                href="https://www.instagram.com/withluv.lily/"
                aria-label="Instagram"
                className="hover:text-zinc-400"
              >
                <Instagram className="h-3 w-3" />
              </a>
            </div>

            <div className="text-xs">✳︎ ✳︎ ✳︎</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
