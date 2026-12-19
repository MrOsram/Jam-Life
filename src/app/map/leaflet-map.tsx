"use client";
import { useRef, useEffect } from "react";
import type { Point } from "@/lib/location";

export type MapPlace = {
  slug: string;
  name: string;
  coords: Point;
  featured?: boolean;
};

/**
 * Interactive OpenStreetMap canvas (ported from the commerce-ecosystem
 * reference): circle markers with permanent labels, click-to-select and
 * optional click-to-pick. Tiles load from openstreetmap.org; when offline
 * the marker layer still renders, so the list beside the map stays usable.
 */
export default function LeafletMap({
  places,
  selected,
  onSelect,
  center,
  height = 360,
}: {
  places: MapPlace[];
  selected?: string;
  onSelect?: (slug: string) => void;
  center?: Point | null;
  height?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const signature = JSON.stringify([
    places.map((p) => [p.slug, p.coords[0], p.coords[1]]),
    selected,
    center,
  ]);
  useEffect(() => {
    let disposed = false;
    let clear = () => {};
    import("leaflet").then((L) => {
      if (disposed || !ref.current) return;
      const map = L.map(ref.current, {
        zoomControl: true,
        attributionControl: true,
        scrollWheelZoom: false,
      }).setView(center || [27.817, 52.326], 14);
      clear = () => map.remove();
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);
      if (center)
        L.circleMarker(center, { radius: 8, fillOpacity: 1 }).addTo(map);
      const coords: [number, number][] = [];
      for (const p of places) {
        if (!Number.isFinite(p.coords[0]) || !Number.isFinite(p.coords[1]))
          continue;
        coords.push([p.coords[0], p.coords[1]]);
        const active = p.slug === selected;
        const label = document.createElement("strong");
        label.innerText = (p.featured ? "★ " : "") + p.name;
        L.circleMarker([p.coords[0], p.coords[1]], {
          radius: active ? 10 : 7,
          color: active ? "#006B49" : "#007A56",
          weight: active ? 3 : 2,
          fillOpacity: 1,
        })
          .addTo(map)
          .bindTooltip(label, {
            permanent: true,
            direction: "top",
            offset: [0, -8],
          })
          .on("click", () => onSelect?.(p.slug));
      }
      if (coords.length && !center)
        map.fitBounds(coords, { maxZoom: 15, padding: [40, 40] });
      else if (selected) {
        const p = places.find((x) => x.slug === selected);
        if (p)
          map.setView([p.coords[0], p.coords[1]], Math.max(map.getZoom(), 15));
      }
    });
    return () => {
      disposed = true;
      clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return (
    <div
      ref={ref}
      dir="ltr"
      className="jam-leaflet"
      style={{
        width: "100%",
        height,
        borderRadius: 18,
        marginBlock: 15,
        zIndex: 0,
      }}
      aria-label="نقشه تعاملی فروشگاه‌های جم"
    />
  );
}
