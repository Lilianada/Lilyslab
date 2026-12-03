import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Webroll (classic)",
  description: "Personal websites, blogs and digital gardens I like, collected by Lilian Ada.",
  alternates: { canonical: "/webroll-v1" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
