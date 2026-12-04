"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import { HOME, countryName, distanceKm, flag, sectionLabel } from "@/lib/visits/geo"
import { COUNTRY_CENTRES } from "@/lib/visits/country-centres"
import { project } from "@/lib/visits/projection.mjs"
import { WORLD_PATH, WORLD_VIEWBOX } from "@/lib/visits/world-map"
import type { RequestGeo } from "@/lib/visits/request-geo"
import type { VisitStats } from "@/lib/visits/vercel"

const REFRESH_MS = 60_000
const ink = "text-neutral-900 dark:text-neutral-100"

const formatNumber = (n: number) => n.toLocaleString("en-US")

const shortDate = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })

const hourName = (hour: number) =>
  hour === 0 ? "midnight" : hour === 12 ? "noon" : `${hour % 12}${hour < 12 ? "am" : "pm"}`

/** 24 hour columns; squares shrink on narrow screens and stop at 18px on wide ones. */
const HOUR_COLUMNS = "repeat(24, minmax(0, 18px))"

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const WEEKDAY_NAMES = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"]

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-16">
    <h2 className="mb-5 text-sm text-muted-foreground">{title}</h2>
    {children}
  </section>
)

/* ---------- The hello line ---------- */

function Hello({
  you,
  place,
  fromCountry,
  total,
}: {
  you: RequestGeo
  place: string
  fromCountry: number | null
  total: number | null
}) {
  // Vercel couldn't place this visitor: the same greeting, without a place or a distance.
  if (!you.country) {
    return (
      <p className="leading-relaxed text-muted-foreground">
        <span className={ink}>Hello, wherever you are 🌍.</span> I&apos;m in {HOME.city}
        {total ? `, and you're one of ${formatNumber(total)} visits so far.` : "."}
      </p>
    )
  }
  const country = countryName(you.country)
  const where = place ? `${place}, ${country}` : country
  const km = you.lat !== null && you.lon !== null ? distanceKm(you.lat, you.lon) : null

  return (
    <p className="leading-relaxed text-muted-foreground">
      <span className={ink}>
        Hello, {where} {flag(you.country)}.
      </span>{" "}
      {km === null
        ? `I'm in ${HOME.city}`
        : km < 30
          ? `You're right here in ${HOME.city} with me`
          : `You're ${formatNumber(km)} km from me in ${HOME.city}`}
      {fromCountry
        ? `, one of ${formatNumber(fromCountry)} ${fromCountry === 1 ? "visit" : "visits"} from ${country} so far.`
        : "."}
    </p>
  )
}

/* ---------- The map ---------- */

/** A curve from a place to me, bowed toward the pole so the lines read as flights. */
function arc([x1, y1]: number[], [x2, y2]: number[]) {
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const length = Math.hypot(x2 - x1, y2 - y1)
  let nx = -(y2 - y1) / (length || 1)
  let ny = (x2 - x1) / (length || 1)
  if (ny > 0) {
    nx = -nx
    ny = -ny
  }
  const bow = length * 0.22
  return `M${x1} ${y1}Q${mx + nx * bow} ${my + ny * bow} ${x2} ${y2}`
}

function Marker({ at, label, below }: { at: number[]; label: string; below?: boolean }) {
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={7} className="fill-white stroke-neutral-950" strokeWidth={3.5} />
      <text
        x={at[0]}
        y={at[1] + (below ? 27 : -15)}
        textAnchor="middle"
        className="fill-neutral-900 text-[17px] font-medium dark:fill-white"
        style={{ paintOrder: "stroke" }}
        stroke="hsl(var(--background))"
        strokeWidth={4}
      >
        {label}
      </text>
    </g>
  )
}

function VisitMap({ you, stats }: { you: RequestGeo; stats: VisitStats | null }) {
  const me = project(HOME.lon, HOME.lat)
  const youAt = you.lat !== null && you.lon !== null ? project(you.lon, you.lat) : null
  // One dot per country, at its centre, sized by its share of the busiest country's visits.
  const points = useMemo(() => {
    const countries = (stats?.countries ?? []).filter(([code]) => COUNTRY_CENTRES[code])
    const max = Math.max(1, ...countries.map(([, visits]) => visits))
    return countries.map(([code, visits]) => {
      const [lat, lon] = COUNTRY_CENTRES[code]
      return { code, visits, r: 3.5 + 10 * Math.sqrt(visits / max), at: project(lon, lat) }
    })
  }, [stats])
  const youNearMe = youAt && Math.hypot(youAt[0] - me[0], youAt[1] - me[1]) < 6

  return (
    <figure className="mt-12">
      <svg viewBox={WORLD_VIEWBOX} className="h-auto w-full overflow-hidden" role="img" aria-label={`A world map of where visits come from, with lines to me in ${HOME.city}`}>
        <path d={WORLD_PATH} className="fill-neutral-200 stroke-background dark:fill-neutral-800" strokeWidth={0.6} />
        <g fill="none" className={ink}>
          {points.map((point) => (
            <path key={`arc-${point.code}`} d={arc(point.at, me)} stroke="currentColor" strokeOpacity={0.22} strokeWidth={0.8} />
          ))}
        </g>
        <g className={ink}>
          {points.map((point) => (
            <circle
              key={`dot-${point.code}`}
              cx={point.at[0]}
              cy={point.at[1]}
              r={point.r}
              fill="currentColor"
              fillOpacity={0.3}
              stroke="currentColor"
              strokeOpacity={0.85}
              strokeWidth={1.2}
            >
              <title>{`${countryName(point.code)}: ${formatNumber(point.visits)} visits`}</title>
            </circle>
          ))}
        </g>
        {youAt && !youNearMe && <Marker at={youAt} label="You" />}
        <Marker at={me} label={youNearMe ? "You & me" : "Me"} below />
      </svg>
      <figcaption className="mt-4 text-sm text-muted-foreground">
        Visits by country over the last {stats?.windowDays ?? 30} days
      </figcaption>
    </figure>
  )
}

/* ---------- At a glance ---------- */

const Glance = ({ value, label }: { value: string; label: string }) => (
  <div>
    <div className={`tabular-nums ${ink}`}>{value}</div>
    <div className="mt-1 text-sm leading-relaxed text-muted-foreground">{label}</div>
  </div>
)

function AtAGlance({ stats }: { stats: VisitStats }) {
  const topReferrer = stats.topReferrers[0]
  const countries = stats.countries.length
  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3">
      <Glance value={formatNumber(stats.total)} label="visits since launch" />
      <Glance value={countries >= 100 ? "100+" : formatNumber(countries)} label={`countries in the last ${stats.windowDays} days`} />
      {stats.busiestDay && (
        <Glance
          value={formatNumber(stats.busiestDay.visits)}
          label={`visits on the busiest day lately, ${shortDate(stats.busiestDay.day)}`}
        />
      )}
      {stats.phonePercent !== null && <Glance value={`${stats.phonePercent}%`} label="of visits on a phone" />}
      {topReferrer && <Glance value={topReferrer[0]} label={`top referrer, ${formatNumber(topReferrer[1])} visits`} />}
    </div>
  )
}

/* ---------- When people show up ---------- */

function Heatmap({ hours }: { hours: number[][] }) {
  const max = Math.max(1, ...hours.flat())
  let busiest = { weekday: 0, hour: 0, visits: -1 }
  hours.forEach((row, weekday) =>
    row.forEach((visits, hour) => {
      if (visits > busiest.visits) busiest = { weekday, hour, visits }
    })
  )

  return (
    <div>
      <div className="grid grid-cols-[2.5rem_1fr] items-center gap-x-2 gap-y-[3px]">
        {hours.map((row, weekday) => (
          <div key={WEEKDAYS[weekday]} className="contents">
            <span className="text-xs text-muted-foreground sm:text-sm">{WEEKDAYS[weekday]}</span>
            <div className="grid gap-[2px] sm:gap-[3px]" style={{ gridTemplateColumns: HOUR_COLUMNS }}>
              {row.map((visits, hour) => (
                <div
                  key={hour}
                  title={`${WEEKDAYS[weekday]} ${hourName(hour)}: ${formatNumber(visits)} ${visits === 1 ? "visit" : "visits"}`}
                  className="aspect-square rounded-[2px] bg-neutral-900 dark:bg-neutral-100 sm:rounded-[3px]"
                  style={{ opacity: 0.07 + 0.93 * (visits / max) }}
                />
              ))}
            </div>
          </div>
        ))}
        <span />
        {/* Same columns as the squares, so each label sits over its hour. */}
        <div className="mt-1 grid gap-[2px] text-xs leading-tight text-muted-foreground sm:gap-[3px]" style={{ gridTemplateColumns: HOUR_COLUMNS }}>
          {[0, 6, 12, 18].map((hour) => (
            <span key={hour} className="whitespace-nowrap" style={{ gridColumn: `${hour + 1} / span 6` }}>
              {hour % 12 || 12}
              <br />
              {hour < 12 ? "am" : "pm"}
            </span>
          ))}
        </div>
      </div>
      {busiest.visits > 0 && (
        <p className="mt-5 text-sm text-muted-foreground">
          Busiest on {WEEKDAY_NAMES[busiest.weekday]} around {hourName(busiest.hour)}, my time in {HOME.city}.
        </p>
      )}
    </div>
  )
}

/* ---------- Last 30 days ---------- */

/** A smooth line that never overshoots below zero or above a peak (monotone cubic). */
function smoothPath(points: [number, number][]) {
  const n = points.length
  if (n < 2) return ""
  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]))
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0]
    if (i === n - 1) return slopes[n - 2]
    return slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2
  })
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i]
    const [x1, y1] = points[i + 1]
    const h = (x1 - x0) / 3
    d += `C${x0 + h} ${y0 + tangents[i] * h} ${x1 - h} ${y1 - tangents[i + 1] * h} ${x1} ${y1}`
  }
  return d
}

function Last30({ days }: { days: VisitStats["days"] }) {
  const [active, setActive] = useState<number | null>(null)
  const width = 600
  const height = 150
  const max = Math.max(1, ...days.map((day) => day.visits))
  const points = days.map((day, i): [number, number] => [
    (i / (days.length - 1)) * width,
    height - 6 - (day.visits / max) * (height - 12),
  ])
  const shown = active === null ? null : days[active]

  const pick = (clientX: number, element: HTMLElement) => {
    const box = element.getBoundingClientRect()
    const index = Math.round(((clientX - box.left) / box.width) * (days.length - 1))
    setActive(Math.max(0, Math.min(days.length - 1, index)))
  }

  return (
    <div>
      <div
        className="relative touch-pan-y"
        onMouseMove={(event) => pick(event.clientX, event.currentTarget)}
        onTouchMove={(event) => pick(event.touches[0].clientX, event.currentTarget)}
        onMouseLeave={() => setActive(null)}
      >
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={`block h-40 w-full ${ink}`} aria-hidden="true">
          <path d={smoothPath(points)} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
        {shown && active !== null && (
          <>
            <div
              className="pointer-events-none absolute inset-y-0 w-px bg-neutral-400/50"
              style={{ left: `${(active / (days.length - 1)) * 100}%` }}
            />
            <div
              className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-neutral-900 ring-2 ring-background dark:bg-neutral-100"
              style={{ left: `${(active / (days.length - 1)) * 100}%`, top: `${(points[active][1] / height) * 100}%` }}
            />
            <div
              className="pointer-events-none absolute top-1/3 z-10 min-w-36 rounded-xl border bg-popover px-3 py-2 text-sm shadow-lg"
              style={
                active < days.length / 2
                  ? { left: `calc(${(active / (days.length - 1)) * 100}% + 12px)` }
                  : { right: `calc(${100 - (active / (days.length - 1)) * 100}% + 12px)` }
              }
            >
              <div className={ink}>{shortDate(shown.day)}</div>
              <div className="mt-1 flex items-center justify-between gap-6 text-muted-foreground">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-neutral-900 dark:bg-neutral-100" />
                  Visits
                </span>
                <span className={`tabular-nums ${ink}`}>{formatNumber(shown.visits)}</span>
              </div>
            </div>
          </>
        )}
      </div>
      <div className="mt-4 flex justify-between text-xs text-muted-foreground">
        {days
          .filter((_, i) => i % 7 === 0)
          .map((day) => (
            <span key={day.day}>{shortDate(day.day)}</span>
          ))}
      </div>
      <table className="sr-only">
        <caption>Visits per day, last 30 days</caption>
        <tbody>
          {days.map((day) => (
            <tr key={day.day}>
              <th scope="row">{day.day}</th>
              <td>{day.visits}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ---------- Ranked lists ---------- */

/** The site's favicon, over its first letter in case there isn't one. */
function Favicon({ host }: { host: string }) {
  const [failed, setFailed] = useState(false)
  const looksLikeHost = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) && !host.startsWith("com.")
  return (
    <span className="relative flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded bg-neutral-500/20 text-[10px] uppercase text-muted-foreground" aria-hidden="true">
      {host.charAt(0)}
      {looksLikeHost && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`https://${host}/favicon.ico`}
          alt=""
          width={20}
          height={20}
          loading="lazy"
          className="absolute inset-0 h-5 w-5"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  )
}

function Ranked({ rows, empty }: { rows: { key: string; icon?: ReactNode; label: string; count: number }[]; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  const max = Math.max(...rows.map((row) => row.count))
  return (
    <ul className="space-y-1">
      {rows.map((row) => (
        <li key={row.key} className="relative flex items-center justify-between gap-3 rounded-lg px-3 py-2">
          <span
            className="absolute inset-y-0 left-0 rounded-lg bg-neutral-500/10"
            style={{ width: `${Math.max(4, (row.count / max) * 100)}%` }}
            aria-hidden="true"
          />
          <span className={`relative flex min-w-0 items-center gap-3 ${ink}`}>
            {row.icon}
            <span className="truncate">{row.label}</span>
          </span>
          <span className="relative tabular-nums text-muted-foreground">{formatNumber(row.count)}</span>
        </li>
      ))}
    </ul>
  )
}

/* ---------- The page ---------- */

const titleCase = (name: string) => name.charAt(0).toUpperCase() + name.slice(1)

export default function VisitsClient({
  you,
  place,
  fromYourCountry,
}: {
  you: RequestGeo
  /** The visitor's state, e.g. "Lagos" (their city if the state isn't known). */
  place: string
  fromYourCountry: number | null
}) {
  const [stats, setStats] = useState<VisitStats | null>(null)
  const [problem, setProblem] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch("/api/visits")
        const body = await response.json()
        if (cancelled) return
        if (!response.ok) {
          setProblem(body.notConfigured ? "The numbers aren't connected yet." : "The numbers didn't load just now. Try again in a minute.")
          return
        }
        setStats(body as VisitStats)
        setProblem(null)
      } catch {
        if (!cancelled) setProblem("The numbers didn't load just now. Try again in a minute.")
      }
    }
    load()
    // Vercel's numbers move every minute or so; check again while the tab is in view.
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") load()
    }, REFRESH_MS)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [])

  return (
    <div className="mx-auto w-full max-w-3xl animate-fade-in px-4 py-12 text-[15px]">
      <header>
        <span className="text-2xl animate-spin">✳︎</span>
        <h1 className="mb-2 text-xl font-medium">Visits</h1>
        <div className="flex flex-col font-mono text-xs text-muted-foreground">
          <div>Created: December 3, 2026</div>
          <div>Last updated: December 4, 2026</div>
          <div>
            Inspired by:{" "}
            <a href="https://zaidmukaddam.com/" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
              Zaid Mukaddam
            </a>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">Where people land on this site from, updated as they happen.</p>
      </header>

      <div className="mt-12">
        <Hello you={you} place={place} fromCountry={fromYourCountry} total={stats?.total ?? null} />
      </div>

      <VisitMap you={you} stats={stats} />

      {!stats ? (
        <p className="mt-16 text-sm text-muted-foreground">{problem ?? "Counting..."}</p>
      ) : (
        <>
          <Section title="At a glance">
            <AtAGlance stats={stats} />
          </Section>

          <Section title="When people show up">
            <Heatmap hours={stats.hours} />
          </Section>

          <Section title={`Last ${stats.windowDays} days`}>
            <Last30 days={stats.days} />
          </Section>

          <div className="mt-16 grid gap-x-8 gap-y-16 md:grid-cols-2">
            <section>
              <h2 className="mb-5 text-sm text-muted-foreground">Top countries</h2>
              <Ranked
                empty="No countries yet."
                rows={stats.countries.slice(0, 8).map(([code, count]) => ({
                  key: code,
                  icon: <span aria-hidden="true">{flag(code)}</span>,
                  label: countryName(code),
                  count,
                }))}
              />
            </section>
            <section>
              <h2 className="mb-5 text-sm text-muted-foreground">Top referrers</h2>
              <Ranked
                empty="Everyone has come straight here lately."
                rows={stats.topReferrers.map(([host, count]) => ({ key: host, icon: <Favicon host={host} />, label: host, count }))}
              />
            </section>
            <section>
              <h2 className="mb-5 text-sm text-muted-foreground">Top pages</h2>
              <Ranked
                empty="No pages yet."
                rows={stats.topPages.map(([section, count]) => ({ key: section, label: sectionLabel(section), count }))}
              />
            </section>
            <section>
              <h2 className="mb-5 text-sm text-muted-foreground">Devices</h2>
              <Ranked
                empty="No devices yet."
                rows={stats.devices.map(([device, count]) => ({ key: device, label: titleCase(device), count }))}
              />
              <h2 className="mb-5 mt-12 text-sm text-muted-foreground">Browsers</h2>
              <Ranked empty="No browsers yet." rows={stats.browsers.map(([browser, count]) => ({ key: browser, label: browser, count }))} />
            </section>
          </div>

          <p className="mt-16 text-xs leading-relaxed text-muted-foreground">
            From Vercel Web Analytics, one count per page view, without cookies. The total counts every visit since I
            turned it on; everything else covers the last {stats.windowDays} days. Where you are only says hello: it&apos;s
            read from this request and never kept.
          </p>
        </>
      )}
    </div>
  )
}
