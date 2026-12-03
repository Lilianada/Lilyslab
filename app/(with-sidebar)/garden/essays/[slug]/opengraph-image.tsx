import { ImageResponse } from "next/og";
import { postSeo } from "@/lib/garden/seo";
import { getAllEssays } from "@/lib/garden/essays";

export const alt = "An essay by Lilian Ada on Lily's Lab";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PETAL_COLORS = ["#E8ADB1", "#F29874", "#FAE680", "#88BF94", "#9EAAFA", "#CCA7ED"];

// Build every essay's card ahead of time, like the essays themselves.
export function generateStaticParams() {
  return getAllEssays().map((essay) => ({ slug: essay.slug }));
}

/** The card people see when a link to an essay is shared: its title, and who wrote it. */
export default async function EssayOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const seo = postSeo("essay", slug);
  const title = seo?.title ?? "An essay";
  const titleSize = title.length > 60 ? 60 : title.length > 35 ? 72 : 84;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "80px 96px",
        background: "#101112",
        color: "#f4f4f2",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 30, color: "#a8a8a3" }}>
        <svg width="56" height="56" viewBox="0 0 120 120">
          {PETAL_COLORS.map((color, index) => (
            <ellipse
              key={color}
              cx="60"
              cy="28"
              rx="15"
              ry="26"
              fill={color}
              transform={`rotate(${index * 60} 60 60)`}
            />
          ))}
          <circle cx="60" cy="60" r="13" fill="#FAE680" stroke="#F29874" strokeWidth="2" />
        </svg>
        Lily's Lab · Essay
      </div>
      <div style={{ display: "flex", fontSize: titleSize, fontWeight: 700, letterSpacing: -2, lineHeight: 1.1, maxWidth: 1000 }}>
        {title}
      </div>
      <div style={{ display: "flex", fontSize: 30, color: "#a8a8a3" }}>by Lilian Ada · lilyslab.xyz</div>
    </div>,
    size
  );
}
