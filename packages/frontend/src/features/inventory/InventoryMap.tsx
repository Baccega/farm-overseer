import { useEffect, useEffectEvent, useRef } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";

type Position = { lat: number; lng: number };
type Props = {
  items: { id: string; name: string; position: Position | null }[];
  position: Position | null;
  onPlace: (position: Position) => void;
  onSelect: (id: string) => void;
};

const itemIcon = L.divIcon({
  className: "",
  html: '<span style="display:block;width:18px;height:18px;border:2px solid white;border-radius:50%;background:#285e48;box-shadow:0 1px 4px #333"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});
const draftIcon = L.divIcon({
  className: "",
  html: '<span style="display:block;width:18px;height:18px;border:2px solid white;border-radius:50%;background:#8b28b5;box-shadow:0 1px 4px #333"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export default function InventoryMap({ items, position, onPlace, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map>(null);
  const fitted = useRef(false);
  const place = useEffectEvent((event: L.LeafletMouseEvent) => {
    onPlace({ lat: event.latlng.lat, lng: event.latlng.lng });
  });
  const select = useEffectEvent((id: string) => onSelect(id));

  useEffect(() => {
    const element = container.current!;
    const map = L.map(element, { maxZoom: 23 }).setView([46.67, 11.16], 16);
    mapRef.current = map;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxNativeZoom: 19,
      maxZoom: 23,
      referrerPolicy: "strict-origin-when-cross-origin",
    }).addTo(map);
    L.control.scale({ imperial: false }).addTo(map);
    map.on("click", place);
    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => map.invalidateSize({ pan: false }));
    resize?.observe(element);
    return () => {
      resize?.disconnect();
      map.remove();
      mapRef.current = null;
      fitted.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current!;
    const layers = L.layerGroup().addTo(map);
    const points: Position[] = [];
    for (const item of items) {
      if (!item.position) continue;
      points.push(item.position);
      const marker = L.marker(item.position, { icon: itemIcon, title: item.name }).addTo(layers);
      marker.getElement()?.setAttribute("aria-label", item.name);
      marker.on("click", () => select(item.id));
    }
    if (!fitted.current && points.length) {
      map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 19 });
      fitted.current = true;
    }
    return () => {
      layers.remove();
    };
  }, [items]);

  useEffect(() => {
    if (!position) return;
    const marker = L.marker(position, {
      icon: draftIcon,
      title: "Draft position",
      interactive: false,
    }).addTo(mapRef.current!);
    return () => {
      marker.remove();
    };
  }, [position]);

  return (
    <div
      ref={container}
      role="region"
      aria-label="Inventory map"
      style={{ height: "100%", minHeight: 320, width: "100%" }}
    />
  );
}
