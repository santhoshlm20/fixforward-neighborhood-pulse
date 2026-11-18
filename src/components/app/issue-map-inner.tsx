import { useEffect, useRef } from "react";
import L from "leaflet";
import { DEFAULT_CENTER } from "@/lib/civic/constants";
import type { MapIssue } from "./map-types";

const CLOSED = ["resolved", "verified", "rejected"];

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#3b82f6";
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export default function IssueMapInner({
  issues,
  mode = "markers",
  onOpen,
  labels,
  className,
}: {
  issues: MapIssue[];
  mode?: "markers" | "hotspots";
  onOpen?: (id: string) => void;
  labels?: { status: (s: MapIssue["status"]) => string; category: (c: MapIssue["category"]) => string; open: string };
  className?: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const openRef = useRef(onOpen);
  openRef.current = onOpen;

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: true, scrollWheelZoom: true }).setView(DEFAULT_CENTER, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    const ro = new ResizeObserver(() => map.current?.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();

    if (mode === "hotspots") {
      // Aggregate into ~1 km cells; bigger, warmer circles = more repeated issues.
      const hot = cssVar("--sev-critical");
      const warm = cssVar("--sev-high");
      const cool = cssVar("--cyan");
      const agg = new Map<string, { lat: number; lng: number; k: number; n: number; open: number }>();
      for (const i of issues) {
        const key = `${Math.round(i.lat * 100)}:${Math.round(i.lng * 100)}`;
        const c = agg.get(key) ?? { lat: 0, lng: 0, k: 0, n: 0, open: 0 };
        c.lat += i.lat;
        c.lng += i.lng;
        c.k += 1;
        c.n += i.reports ?? 1;
        if (!CLOSED.includes(i.status)) c.open += 1;
        agg.set(key, c);
      }
      for (const c of agg.values()) {
        const color = c.n >= 5 ? hot : c.n >= 3 ? warm : cool;
        L.circle([c.lat / c.k, c.lng / c.k], {
          radius: 250 + c.n * 120,
          color,
          weight: 1,
          fillColor: color,
          fillOpacity: Math.min(0.6, 0.18 + c.n * 0.07),
        })
          .bindTooltip(`${c.n} report${c.n === 1 ? "" : "s"} here · ${c.open} open`, { direction: "top" })
          .addTo(g);
      }
      return;
    }

    for (const i of issues) {
      const size = i.priority >= 80 ? 30 : i.priority >= 60 ? 26 : 22;
      const icon = L.divIcon({
        className: "",
        html: `<div class="ff-marker" data-sev="${i.severity}" data-closed="${CLOSED.includes(i.status)}" style="width:${size}px;height:${size}px">${i.priority}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      const popup = document.createElement("div");
      popup.style.minWidth = "200px";
      popup.innerHTML = `
        <div style="font-size:11px;opacity:.7;margin-bottom:2px">${esc(i.ref ?? "")} · ${esc(labels?.category(i.category) ?? i.category)}</div>
        <div style="font-weight:700;margin-bottom:6px;line-height:1.25">${esc(i.title)}</div>
        <div style="font-size:12px;margin-bottom:8px">${esc(labels?.status(i.status) ?? i.status)} · Priority ${i.priority}${i.area ? " · " + esc(i.area) : ""}${i.reports && i.reports > 1 ? ` · ${i.reports} reports` : ""}</div>`;
      if (openRef.current) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = labels?.open ?? "Open issue →";
        btn.style.cssText = "font-weight:700;font-size:12px;color:var(--color-primary);background:none;border:0;padding:0;cursor:pointer";
        btn.addEventListener("click", () => openRef.current?.(i.id));
        popup.appendChild(btn);
      }
      L.marker([i.lat, i.lng], { icon, title: i.title, alt: i.title }).bindPopup(popup).addTo(g);
    }
  }, [issues, mode, labels]);

  return <div ref={el} className={className} role="region" aria-label="Map of reported issues" />;
}
