import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import type { Root, Element } from "hast";
import { visit } from "unist-util-visit";

/**
 * Feed readers show an item's content as HTML, so markdown sent as-is turns up
 * as raw asterisks and hashes. This turns a post's markdown into HTML a reader
 * can show: Obsidian wikilinks become plain text, and links and images that
 * point inside the site get the full address, since a reader has no site to
 * resolve them against.
 */
export function markdownToFeedHtml(markdown: string, siteUrl: string): string {
  const prepared = markdown
    .replace(/!\[\[[^\]]*\]\]/g, "") // Obsidian embeds: nothing a reader can show
    .replace(/\[\[([^\]|]*)\|?([^\]]*)\]\]/g, (_match, target: string, label: string) => label || target);

  const absolute = () => (tree: Root) => {
    visit(tree, "element", (node: Element) => {
      for (const attribute of ["href", "src"] as const) {
        const value = node.properties?.[attribute];
        if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
          node.properties[attribute] = `${siteUrl}${value}`;
        }
      }
    });
  };

  return String(
    unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkRehype, { allowDangerousHtml: true })
      .use(absolute)
      .use(rehypeStringify, { allowDangerousHtml: true })
      .processSync(prepared)
  );
}
