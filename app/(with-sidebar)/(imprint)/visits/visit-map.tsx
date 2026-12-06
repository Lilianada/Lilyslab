"use client"

import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTheme } from "next-themes"
import type { Map as MapLibreMap, GeoJSONSource } from "maplibre-gl"
import { HOME, countryName } from "@/lib/visits/geo"
import { COUNTRY_CENTRES } from "@/lib/visits/country-centres"
import type { RequestGeo } from "@/lib/visits/request-geo"
import type { VisitStats } from "@/lib/visits/vercel"

/** CARTO's free basemaps: no account or key, just the credit in the corner. */
const STYLES = {
  light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
  dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
}

type LonLat = [number, number]

/** A curve from a place to me, bowed toward the pole so the lines read as flights. */
function arc([x1, y1]: LonLat, [x2, y2]: LonLat): LonLat[] {
  const length = Math.hypot(x2 - x1, y2 - y1)
  let nx = -(y2 - y1) / (length || 1)
  let ny = (x2 - x1) / (length || 1)
  if (ny < 0) {
    nx = -nx
    ny = -ny
  }
  const bow = length * 0.22
  const control: LonLat = [(x1 + x2) / 2 + nx * bow, (y1 + y2) / 2 + ny * bow]
  return Array.from({ length: 33 }, (_, i) => {
    const t = i / 32
    const u = 1 - t
    return [u * u * x1 + 2 * u * t * control[0] + t * t * x2, u * u * y1 + 2 * u * t * control[1] + t * t * y2]
  })
}

/** The white dot with a label used for "You" and "Me". */
type Side = "above" | "below" | "left" | "right"
const SIDE_CLASSES: Record<Side, string> = {
  above: "bottom-4 left-1/2 -translate-x-1/2",
  below: "top-4 left-1/2 -translate-x-1/2",
  left: "right-4 top-1/2 -translate-y-1/2",
  right: "left-4 top-1/2 -translate-y-1/2",
}

function markerElement(label: string, side: Side) {
  const element = document.createElement("div")
  element.className = "relative h-3.5 w-3.5 rounded-full border-[3px] border-neutral-950 bg-white"
  const text = document.createElement("span")
  text.textContent = label
  text.className = `pointer-events-none absolute whitespace-nowrap text-[15px] font-medium text-neutral-900 dark:text-white ${SIDE_CLASSES[side]}`
  text.style.textShadow = "0 0 3px hsl(var(--background)), 0 0 3px hsl(var(--background)), 0 0 3px hsl(var(--background))"
  element.appendChild(text)
  return element
}

export default function VisitMap({ you, stats }: { you: RequestGeo; stats: VisitStats | null }) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const [ready, setReady] = useState(false)
  const { resolvedTheme } = useTheme()
  const dark = resolvedTheme === "dark"

  const me: LonLat = [HOME.lon, HOME.lat]
  const youAt: LonLat | null = you.lat !== null && you.lon !== null ? [you.lon, you.lat] : null
  const apart = youAt ? Math.hypot(youAt[0] - me[0], youAt[1] - me[1]) : Infinity
  const youNearMe = apart < 1
  // Close but not together (Lagos and Abuja, say): labels go out to the sides so they don't collide.
  const youWest = youAt !== null && youAt[0] < me[0]
  const sides: { you: Side; me: Side } =
    apart < 12 ? { you: youWest ? "left" : "right", me: youWest ? "right" : "left" } : { you: "above", me: "below" }

  // One dot per country, at its centre, sized by its share of the busiest country's visits.
  const data = useMemo(() => {
    const countries = (stats?.countries ?? []).filter(([code]) => COUNTRY_CENTRES[code])
    const max = Math.max(1, ...countries.map(([, visits]) => visits))
    const points = countries.map(([code, visits]) => {
      const [lat, lon] = COUNTRY_CENTRES[code]
      return { code, visits, radius: 3 + 9 * Math.sqrt(visits / max), at: [lon, lat] as LonLat }
    })
    return {
      dots: {
        type: "FeatureCollection" as const,
        features: points.map((point) => ({
          type: "Feature" as const,
          properties: { radius: point.radius, label: `${countryName(point.code)}: ${point.visits.toLocaleString()} visits` },
          geometry: { type: "Point" as const, coordinates: point.at },
        })),
      },
      arcs: {
        type: "FeatureCollection" as const,
        features: points.map((point) => ({
          type: "Feature" as const,
          properties: {},
          geometry: { type: "LineString" as const, coordinates: arc(point.at, me) },
        })),
      },
    }
    // `me` never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats])

  // The map itself: made again when the theme flips, since the basemap changes with it.
  useEffect(() => {
    if (!container.current) return
    let cancelled = false
    let map: MapLibreMap | null = null
    setReady(false)

    import("maplibre-gl").then(({ default: maplibregl }) => {
      if (cancelled || !container.current) return
      const ink = dark ? "#ffffff" : "#171717"
      map = new maplibregl.Map({
        container: container.current,
        style: dark ? STYLES.dark : STYLES.light,
        center: [15, 22],
        zoom: 0.6,
        minZoom: 0.3,
        maxZoom: 7,
        attributionControl: { compact: true },
        // Scrolling over the map zooms it, no key needed, like the map that inspired it.
        scrollZoom: true,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      })
      map.touchZoomRotate.disableRotation()
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right")
      mapRef.current = map

      map.on("load", () => {
        if (!map) return
        map.addSource("arcs", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
        map.addSource("dots", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
        map.addLayer({
          id: "arcs",
          type: "line",
          source: "arcs",
          paint: { "line-color": ink, "line-opacity": 0.25, "line-width": 1 },
        })
        map.addLayer({
          id: "dots",
          type: "circle",
          source: "dots",
          paint: {
            "circle-radius": ["get", "radius"],
            "circle-color": ink,
            "circle-opacity": 0.3,
            "circle-stroke-color": ink,
            "circle-stroke-opacity": 0.85,
            "circle-stroke-width": 1.2,
          },
        })

        // Hover a dot to see the country and its visits.
        const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10 })
        map.on("mousemove", "dots", (event) => {
          const feature = event.features?.[0]
          if (!map || !feature) return
          map.getCanvas().style.cursor = "pointer"
          popup
            .setLngLat(event.lngLat)
            .setText(String(feature.properties.label))
            .addTo(map)
        })
        map.on("mouseleave", "dots", () => {
          if (!map) return
          map.getCanvas().style.cursor = ""
          popup.remove()
        })

        if (youAt && !youNearMe) new maplibregl.Marker({ element: markerElement("You", sides.you) }).setLngLat(youAt).addTo(map)
        new maplibregl.Marker({ element: markerElement(youNearMe ? "You & me" : "Me", youNearMe ? "below" : sides.me) }).setLngLat(me).addTo(map)
        // Start the credit folded to its ⓘ button, so it doesn't cover the map.
        container.current
          ?.querySelector(".maplibregl-ctrl-attrib")
          ?.classList.remove("maplibregl-compact-show")
        setReady(true)
      })
    })

    return () => {
      cancelled = true
      map?.remove()
      mapRef.current = null
    }
    // The markers only depend on where you are, which doesn't change on the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark])

  // New numbers every minute: swap the data, keep the view where it is.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    ;(map.getSource("dots") as GeoJSONSource | undefined)?.setData(data.dots)
    ;(map.getSource("arcs") as GeoJSONSource | undefined)?.setData(data.arcs)
  }, [ready, data])

  return (
    <figure className="mt-12">
      <div
        ref={container}
        className="aspect-[2/1] w-full overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900"
        role="img"
        aria-label={`A map of where visits come from, with lines to me in ${HOME.city}. Scroll over it or use the buttons to zoom, and drag to move around.`}
      />
      <figcaption className="mt-4 text-sm text-muted-foreground">
        Visits by country over the last {stats?.windowDays ?? 30} days
      </figcaption>
    </figure>
  )
}
