import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "../../components/ui/button";
import type { Coordinates } from "./geometry";

type Place = { label: string; position: Coordinates };
type Feature = {
  geometry?: { coordinates?: unknown[] };
  properties?: Record<string, unknown>;
};

function validPosition(lat: number, lng: number) {
  return Math.abs(lat) <= 85 && Math.abs(lng) <= 180;
}

export function MapSearch({ onLocation }: { onLocation: (position: Coordinates) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [message, setMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = query.trim();
    if (!text || request.current) return;
    setResults([]);
    setMessage("");

    const pair = text.match(/^([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)$/);
    if (pair) {
      const lat = Number(pair[1]);
      const lng = Number(pair[2]);
      if (validPosition(lat, lng)) onLocation({ lat, lng });
      else setMessage("Enter a latitude from −85 to 85 and a longitude from −180 to 180.");
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setSearching(true);
    try {
      const params = new URLSearchParams({ q: text, limit: "5" });
      const response = await fetch("https://photon.komoot.io/api/?" + params, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("Place search failed");
      const data = (await response.json()) as { features: Feature[] };
      const places = data.features.flatMap(({ geometry, properties }) => {
        const [lng, lat] = geometry?.coordinates ?? [];
        if (typeof lat !== "number" || typeof lng !== "number" || !validPosition(lat, lng))
          return [];
        const street = [properties?.street, properties?.housenumber]
          .filter((part) => typeof part === "string" && part)
          .join(" ");
        const names = [
          properties?.name,
          street,
          properties?.city,
          properties?.state,
          properties?.country,
        ];
        const label = [...new Set(names.filter((name) => typeof name === "string" && name))].join(
          ", ",
        );
        return label ? [{ label, position: { lat, lng } }] : [];
      });
      if (controller.signal.aborted) return;
      setResults(places);
      if (!places.length) setMessage("No places found.");
    } catch {
      if (!controller.signal.aborted)
        setMessage("Place search is unavailable. Try again or enter coordinates.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setSearching(false);
    }
  }

  return (
    <div className="field-map-search">
      <form className="field-editor-row" onSubmit={search}>
        <label>
          Go to
          <input
            type="search"
            value={query}
            placeholder="Place, address, or latitude, longitude"
            required
            disabled={searching}
            onChange={(event) => {
              setQuery(event.target.value);
              setResults([]);
              setMessage("");
            }}
          />
        </label>
        <Button type="submit" size="sm" variant="outline" disabled={searching}>
          {searching ? "Searching…" : "Go"}
        </Button>
      </form>
      {message && <p role="status">{message}</p>}
      {results.length > 0 && (
        <div className="field-map-search-results" role="group" aria-label="Places found">
          {results.map(({ label, position }, index) => (
            <Button
              key={index}
              size="sm"
              variant="ghost"
              onClick={() => {
                onLocation(position);
                setResults([]);
                setQuery(label);
              }}
            >
              {label}
            </Button>
          ))}
          <small>
            Search data ©{" "}
            <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>
          </small>
        </div>
      )}
    </div>
  );
}
