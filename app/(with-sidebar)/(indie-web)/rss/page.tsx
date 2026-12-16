import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { Separator } from '@/components/ui/separator';
import { RssIcon, FileJson, ExternalLink } from 'lucide-react';

export const metadata: Metadata = {
  title: 'RSS Feeds',
  description: "Follow Lily's Lab by RSS: every new essay, note and log in your feed reader, with no algorithm deciding what you see.",
  alternates: { canonical: '/rss' },
};

export default function RssPage() {
  const siteURL = process.env.SITE_URL || 'https://lilyslab.xyz';
  
  return (
    <div className="max-w-3xl mx-auto animate-fade-in sm:px-6 py-12">
      <header className="mb-6">
        <h1 className="mb-1 text-2xl font-semibold">RSS Feeds</h1>
        <p className="text-sm text-muted-foreground">
          The best way to follow along, with no algorithm in the way.
        </p>
      </header>

      <Separator className="my-6" />

      <div className="prose dark:prose-invert max-w-none">
        <p>
          The independent web is one of the few places where you can follow
          someone&apos;s work without an algorithm deciding whether you see it.
          RSS is how. Add the feed below to a feed reader and every new post
          shows up there, in order, for as long as you want it to. No account,
          no tracking, and you can unsubscribe any time.
        </p>
        <p>
          Lilyslab offers RSS feeds to help you stay updated with the latest content. 
          The feeds include writings, notes, daily logs, micro blog posts, word of the day entries, 
          and logs from the digital garden and workshop.
        </p>

        <h2 className="text-lg font-semibold mt-8">Available Feed Formats</h2>
        
        <div className="grid gap-4 mt-4">
          <div className="flex items-start gap-3 p-4 rounded-lg border">
            <div className="mt-1">
              <RssIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold">RSS Feed</h3>
              <p className="text-sm text-muted-foreground mb-2">
                Standard RSS 2.0 format, compatible with most feed readers.
              </p>
              <div className="flex gap-2">
                <a 
                  href="/feed" 
                  className="text-sm flex items-center gap-1 text-primary hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>View RSS Feed</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-lg border">
            <div className="mt-1">
              <RssIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Atom Feed</h3>
              <p className="text-sm text-muted-foreground mb-2">
                Atom format, an alternative to RSS with some additional features.
              </p>
              <a 
                href="/feed?format=atom" 
                className="text-sm flex items-center gap-1 text-primary hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>View Atom Feed</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 rounded-lg border">
            <div className="mt-1">
              <FileJson className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold">JSON Feed</h3>
              <p className="text-sm text-muted-foreground mb-2">
                Modern JSON format for feeds, easier to parse for developers.
              </p>
              <a 
                href="/feed?format=json" 
                className="text-sm flex items-center gap-1 text-primary hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>View JSON Feed</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        <h2 className="text-lg font-semibold mt-8">How to Use</h2>
        <p>
          To subscribe to these feeds, you can use any RSS reader such as:
        </p>
        <ul>
          <li>Feedly</li>
          <li>Inoreader</li>
          <li>NewsBlur</li>
          <li>Feedbin</li>
          <li>NetNewsWire (for macOS/iOS)</li>
        </ul>
        <p>
          Simply add the feed URL to your reader of choice to start receiving updates.
        </p>
      </div>
    </div>
  );
}
