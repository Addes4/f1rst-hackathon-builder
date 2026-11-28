import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import type { NetworkEvent } from "@/lib/natverk/types";

type L = typeof Leaflet;

interface Props {
  events: NetworkEvent[];
  activeId: string | null;
  onSelect: (id: string) => void;
  picking?: boolean;
  draft?: { lat: number; lng: number } | null;
  onPick?: (lat: number, lng: number) => void;
}

/** Karta med eventen. Leaflet laddas bara i webbläsaren. */
export function EventMap({ events, activeId, onSelect, picking = false, draft = null, onPick }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const lib = useRef<L | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((mod) => {
      const Lf = ((mod as unknown as { default?: L }).default ?? mod) as L;
      if (cancelled || !el.current || map.current) return;
      lib.current = Lf;
      const m = Lf.map(el.current, { scrollWheelZoom: false }).setView([59.35, 18.02], 11);
      Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bidragsgivare',
        maxZoom: 19,
      }).addTo(m);
      layer.current = Lf.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m || !picking || !onPick) return;
    const handler = (e: Leaflet.LeafletMouseEvent) => onPick(e.latlng.lat, e.latlng.lng);
    m.on("click", handler);
    m.getContainer().style.cursor = "crosshair";
    return () => {
      m.off("click", handler);
      m.getContainer().style.cursor = "";
    };
  }, [ready, picking, onPick]);

  useEffect(() => {
    const Lf = lib.current;
    const group = layer.current;
    if (!Lf || !group) return;
    group.clearLayers();
    for (const ev of events) {
      const icon = Lf.divIcon({
        className: "",
        html: `<div class="event-pin${ev.id === activeId ? " is-active" : ""}"></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      Lf.marker([ev.lat, ev.lng], { icon, title: ev.title, keyboard: true })
        .on("click", () => onSelect(ev.id))
        .bindTooltip(ev.title, { direction: "top", offset: [0, -10] })
        .addTo(group);
    }
    if (draft) {
      const icon = Lf.divIcon({ className: "", html: `<div class="event-pin is-draft"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] });
      Lf.marker([draft.lat, draft.lng], { icon, title: "Ny plats" }).addTo(group);
    }
  }, [ready, events, activeId, draft, onSelect]);

  useEffect(() => {
    const ev = events.find((e) => e.id === activeId);
    if (ev && map.current) map.current.panTo([ev.lat, ev.lng]);
  }, [activeId, events]);

  return (
    <div
      ref={el}
      className="h-[360px] w-full overflow-hidden rounded-2xl border border-border lg:h-[560px]"
      role="region"
      aria-label="Karta över nätverksevent. Eventen finns också i listan."
    />
  );
}
