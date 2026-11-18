import { useEffect, useRef } from "react";
import L from "leaflet";

export default function LocationPickerInner({ value, onChange, className }: { value: [number, number]; onChange: (v: [number, number]) => void; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current).setView(value, 15);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(m);
    const icon = L.divIcon({ className: "", html: `<div class="ff-marker" data-sev="critical" style="width:26px;height:26px">📍</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });
    marker.current = L.marker(value, { draggable: true, icon, keyboard: true, title: "Issue location" }).addTo(m);
    marker.current.on("dragend", () => {
      const p = marker.current!.getLatLng();
      cb.current([p.lat, p.lng]);
    });
    m.on("click", (e: L.LeafletMouseEvent) => cb.current([e.latlng.lat, e.latlng.lng]));
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!marker.current || !map.current) return;
    const cur = marker.current.getLatLng();
    if (Math.abs(cur.lat - value[0]) > 1e-7 || Math.abs(cur.lng - value[1]) > 1e-7) {
      marker.current.setLatLng(value);
      map.current.panTo(value);
    }
  }, [value]);

  return <div ref={el} className={className} role="application" aria-label="Pick the issue location on the map" />;
}
