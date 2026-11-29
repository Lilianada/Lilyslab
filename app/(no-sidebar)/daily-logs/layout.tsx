import React from 'react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Daily Logs',
  description: "Lilian Ada's private daily logs.",
  // Private, so search engines are asked to stay out.
  robots: { index: false, follow: false },
};

export default function DailyLogsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="daily-logs-layout">
      {children}
    </div>
  );
}
