"use client"

import dynamic from "next/dynamic"
import React, { Suspense } from 'react';
import { MarkdownSkeleton } from '@/components/markdown/markdown-renderer';

// Lazy load the MarkdownRenderer component
const MarkdownRenderer = dynamic(() => import("@/components/markdown"), {
  loading: () => <MarkdownSkeleton />,
})

interface EssayMarkdownWrapperProps {
  content: string;
}

export function EssayMarkdownWrapper({ content }: EssayMarkdownWrapperProps) {
  return (
    // Essay text is set in DM Mono for now, to try it out. Remove "font-dmmono essay-dm-mono" to go back.
    <div className="font-sans">
      <Suspense fallback={<MarkdownSkeleton />}>
        <MarkdownRenderer content={content} />
      </Suspense>
    </div>
  );
}
