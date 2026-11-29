"use client"

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { EVENTS } from "@/lib/analytics"
import type { Range, Ranked, Statistics } from "@/lib/umami"

const RANGE_LABELS: Record<Range, string> = { "24h": "24 hours", "7d": "7 days", "30d": "30 days", "90d": "90 days" }

/** Plain names for my custom events. */
const EVENT_NAMES: Record<string, string> = {
  [EVENTS.welcomeAudioPlay]: "Played the welcome audio",
  [EVENTS.blogrollClick]: "Clicked a webroll link",
  [EVENTS.rssSubscribeClick]: "Clicked the RSS feed",
  [EVENTS.externalLinkClick]: "Clicked a link out",
  [EVENTS.randomPageClick]: "Took a wander",
}

const formatPoint = (date: string, unit: Statistics["unit"]) =>
  new Date(date.replace(" ", "T")).toLocaleString("en-GB", unit === "hour" ? { hour: "numeric", minute: "2-digit" } : { day: "numeric", month: "short" })

const duration = (seconds: number) =>
  seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`

function change(now: number, before: number | undefined) {
  if (!before) return null
  const percent = Math.round(((now - before) / before) * 100)
  return `${percent >= 0 ? "+" : ""}${percent}% on the period before`
}

function Panel({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-lg border bg-card/60 p-5 ${className}`}>
      <h2 className="mb-4 font-mono text-xs uppercase tracking-wide text-muted-foreground">{title}</h2>
      {children}
    </section>
  )
}

const Stat = ({ label, value, note }: { label: string; value: string; note?: string | null }) => (
  <div className="min-w-0">
    <div className="text-2xl font-medium tabular-nums sm:text-3xl">{value}</div>
    <div className="mt-0.5 font-mono text-[11px] text-muted-foreground">{label}</div>
    {note && <div className="font-mono text-[10px] text-muted-foreground/80">{note}</div>}
  </div>
)

function RankedList({ items, empty = "Nothing yet", names }: { items: Ranked; empty?: string; names?: Record<string, string> }) {
  if (items.length === 0) return <p className="text-xs text-muted-foreground">{empty}</p>
  const max = Math.max(...items.map(([, count]) => count))
  return (
    <ul className="space-y-1">
      {items.map(([name, count]) => (
        <li key={name} className="relative flex justify-between gap-3 rounded px-1.5 py-0.5 text-xs">
          <span className="absolute inset-y-0 left-0 rounded bg-primary/10" style={{ width: `${(count / max) * 100}%` }} aria-hidden="true" />
          <span className="relative truncate text-muted-foreground" title={name}>{names?.[name] ?? name}</span>
          <span className="relative tabular-nums">{count.toLocaleString("en-US")}</span>
        </li>
      ))}
    </ul>
  )
}

function Bars({ series, unit }: { series: Statistics["series"]; unit: Statistics["unit"] }) {
  const [active, setActive] = useState<number | null>(null)
  if (series.length === 0) return <p className="text-xs text-muted-foreground">No visits in this period yet.</p>
  const max = Math.max(1, ...series.map((point) => point.pageviews))
  const shown = active === null ? null : series[active]

  return (
    <div>
      <p className="mb-2 h-4 text-xs text-muted-foreground" aria-hidden="true">
        {shown
          ? `${formatPoint(shown.date, unit)}: ${shown.pageviews} views, ${shown.visitors} visitors`
          : `Page views per ${unit}`}
      </p>
      <div className="flex h-28 items-end gap-px border-b" aria-hidden="true" onMouseLeave={() => setActive(null)}>
        {series.map((point, index) => (
          <div
            key={point.date}
            className="flex h-full flex-1 items-end"
            onMouseEnter={() => setActive(index)}
            onClick={() => setActive(index)}
          >
            {point.pageviews > 0 && (
              <div
                className={`w-full rounded-t bg-primary transition-opacity ${active === index ? "" : "opacity-75"}`}
                style={{ height: `${Math.max(4, (point.pageviews / max) * 100)}%` }}
              />
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-muted-foreground" aria-hidden="true">
        <span>{formatPoint(series[0].date, unit)}</span>
        <span>{formatPoint(series[series.length - 1].date, unit)}</span>
      </div>
      <table className="sr-only">
        <caption>Page views and visitors per {unit}</caption>
        <tbody>
          {series.map((point) => (
            <tr key={point.date}>
              <th scope="row">{point.date}</th>
              <td>{point.pageviews} views</td>
              <td>{point.visitors} visitors</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** My Umami numbers, in my own design. Only I can see this. */
export default function StatisticsPage() {
  const { user, isAdmin, loading } = useAuth()
  const router = useRouter()
  const [range, setRange] = useState<Range>("30d")
  const [data, setData] = useState<Statistics | null>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  const [error, setError] = useState<{ message: string; notConfigured?: boolean } | null>(null)

  useEffect(() => {
    if (!loading && !isAdmin) router.push("/")
  }, [loading, isAdmin, router])

  useEffect(() => {
    if (!user || !isAdmin) return
    let cancelled = false
    setError(null)
    ;(async () => {
      try {
        const token = await user.getIdToken()
        const response = await fetch(`/api/ctrl-room/statistics?range=${range}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const body = await response.json()
        if (cancelled) return
        if (!response.ok) setError({ message: body.error, notConfigured: body.notConfigured })
        else if (body.shareUrl) setShareUrl(body.shareUrl)
        else setData(body)
      } catch {
        if (!cancelled) setError({ message: "Couldn't load the statistics." })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user, isAdmin, range])

  if (loading || !isAdmin) {
    return loading ? (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    ) : null
  }

  const shown = data?.range === range ? data : null

  return (
    <div className="mx-auto w-full max-w-4xl animate-fade-in pb-8 pt-16 sm:px-4">
      <header className="mb-6">
        <Link href="/ctrl-room" className="font-mono text-xs text-muted-foreground hover:text-foreground">
          ← CTRL Room
        </Link>
        <h1 className="mb-1 mt-3 text-xl font-medium">Statistics</h1>
        <p className="text-sm text-muted-foreground">Who visits, where they come from, and what they do. From Umami, no cookies.</p>
        <div className={`mt-4 flex flex-wrap gap-2 ${shareUrl ? "hidden" : ""}`} role="group" aria-label="Period">
          {(Object.keys(RANGE_LABELS) as Range[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              aria-pressed={range === key}
              className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                range === key ? "border-foreground/40 bg-accent text-foreground" : "border-border bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {RANGE_LABELS[key]}
            </button>
          ))}
        </div>
      </header>

      {shareUrl ? (
        <section className="overflow-hidden rounded-lg border bg-card/60">
          <iframe
            src={shareUrl}
            title="Umami statistics"
            className="h-[80vh] w-full"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <p className="border-t px-4 py-2 font-mono text-[11px] text-muted-foreground">
            Umami&apos;s own dashboard, from the share link.{" "}
            <a href={shareUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
              Open it full size
            </a>
          </p>
        </section>
      ) : error ? (
        <Panel title={error.notConfigured ? "Not set up yet" : "Something went wrong"}>
          {error.notConfigured ? (
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Tracking is on. To show the numbers here:</p>
              <ol className="list-decimal space-y-1 pl-5 text-xs">
                <li>In Umami, open the website&apos;s settings and turn on <span className="text-foreground">Share URL</span>.</li>
                <li>
                  On Netlify, add it as <span className="font-mono text-foreground">UMAMI_SHARE_URL</span> (Site configuration → Environment
                  variables), then redeploy.
                </li>
              </ol>
            </div>
          ) : (
            <p className="text-xs text-codeRed">{error.message}</p>
          )}
        </Panel>
      ) : !shown ? (
        <p className="text-xs text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="Overview" className="md:col-span-2">
            <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
              <Stat label="Visitors" value={shown.totals.visitors.toLocaleString("en-US")} note={change(shown.totals.visitors, shown.previous?.visitors)} />
              <Stat label="Page views" value={shown.totals.pageviews.toLocaleString("en-US")} note={change(shown.totals.pageviews, shown.previous?.pageviews)} />
              <Stat label="Average visit" value={duration(shown.totals.avgVisitSeconds)} />
              <Stat label="Left after one page" value={`${shown.totals.bounceRate}%`} />
              <Stat label="Here right now" value={String(shown.activeNow)} />
            </div>
            <Bars series={shown.series} unit={shown.unit} />
          </Panel>
          <Panel title="Popular pages"><RankedList items={shown.pages} /></Panel>
          <Panel title="Came from"><RankedList items={shown.referrers} empty="Everyone came directly" /></Panel>
          <Panel title="Countries"><RankedList items={shown.countries} /></Panel>
          <Panel title="Cities"><RankedList items={shown.cities} /></Panel>
          <Panel title="Devices"><RankedList items={shown.devices} /></Panel>
          <Panel title="What people did"><RankedList items={shown.events} names={EVENT_NAMES} empty="No clicks recorded yet" /></Panel>
          <Panel title="Webroll links clicked"><RankedList items={shown.blogrollLinks} /></Panel>
          <Panel title="Links out clicked"><RankedList items={shown.outboundLinks} /></Panel>
        </div>
      )}
    </div>
  )
}
