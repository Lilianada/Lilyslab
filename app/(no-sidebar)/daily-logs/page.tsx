"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/auth-context";
import type { DisplayLog } from "@/lib/garden/daily-logs";
import DailyLogsClient from "@/components/daily-logs/DailyLogsClient";

/**
 * Daily logs are private. The logs never ship with the page: they're fetched
 * from an API that checks I'm signed in as admin, so visitors never get them.
 */
export default function DailyLogsPage() {
  const { user, isAdmin, loading } = useAuth();
  const [logs, setLogs] = useState<DisplayLog[] | null>(null);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!user || !isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/daily-logs", { headers: { Authorization: `Bearer ${token}` } });
        if (!response.ok) throw new Error(String(response.status));
        const data = await response.json();
        if (!cancelled) setLogs(data.logs);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user, isAdmin]);

  // Visitors never see this page: the sidebar link is locked, and typing the
  // address just sends them home.
  useEffect(() => {
    if (!loading && !isAdmin) router.replace("/");
  }, [loading, isAdmin, router]);

  if (loading || !isAdmin || (!logs && !failed)) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (failed) {
    return <p className="mx-auto max-w-xl px-4 pt-16 font-nitti text-sm text-muted-foreground">Couldn&apos;t load the logs just now. Try refreshing.</p>;
  }

  return <DailyLogsClient logs={logs ?? []} />;
}
