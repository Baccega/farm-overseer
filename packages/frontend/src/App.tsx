import { lazy, Suspense, useState } from "react";
import { Leaf, Sprout, MapPin, Droplets, ArrowUpRight } from "lucide-react";
import { Button } from "./components/ui/button";
import { Card } from "./components/ui/card";
import { fields, type Field, type Period } from "./data";
import type { DraftField } from "./features/field-editor/geometry";

const Inventory = lazy(() => import("./features/inventory/Inventory"));
const FieldEditor = lazy(() => import("./features/field-editor/FieldEditor"));

function FieldMap({ selected, onSelect }: { selected: Field; onSelect: (id: string) => void }) {
  return (
    <Card className="map-card">
      <div className="card-heading">
        <div>
          <p className="eyebrow">YOUR LAND</p>
          <h2>Field map</h2>
        </div>
        <span className="subtle">Illustration · not to scale</span>
      </div>
      <div className="map" role="group" aria-label="Illustrated field selection">
        {fields.map((field, i) => (
          <button
            key={field.id}
            type="button"
            aria-pressed={field.id === selected.id}
            onClick={() => onSelect(field.id)}
            className={`plot plot-${i} ${field.id === selected.id ? "selected" : ""}`}
          >
            <MapPin size={18} />
            <strong>{field.name}</strong>
            <span>{field.area} ha</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
function ScoreChart({
  field,
  period,
  setPeriod,
}: {
  field: Field;
  period: Period;
  setPeriod: (p: Period) => void;
}) {
  return (
    <Card className="panel">
      <div className="card-heading">
        <div>
          <p className="eyebrow">FIELD HEALTH</p>
          <h2>Smart score</h2>
        </div>
        <div className="periods" role="group" aria-label="Score period">
          {(["Month", "Season", "Year"] as const).map((p) => (
            <Button
              key={p}
              variant={period === p ? "default" : "ghost"}
              size="sm"
              aria-pressed={period === p}
              onClick={() => setPeriod(p)}
            >
              {p}
            </Button>
          ))}
        </div>
      </div>
      <div className="score-line">
        <strong>
          {field.values[period].at(-1)}
          <small> / 100</small>
        </strong>
        <span>Sample score for {field.name}</span>
      </div>
      <div
        className="chart"
        role="img"
        aria-label={`${period} sample scores: ${field.values[period].join(", ")}`}
      >
        {field.values[period].map((v, i) => (
          <div key={i} className="bar" style={{ height: `${v}%` }} />
        ))}
      </div>
      <div className="chart-label">
        <span>Earlier</span>
        <span>
          {period === "Month" ? "Last month" : period === "Season" ? "This season" : "This year"}
        </span>
        <span>Latest</span>
      </div>
    </Card>
  );
}
export default function App() {
  const [selectedId, setSelectedId] = useState(fields[0]!.id);
  const [period, setPeriod] = useState<Period>("Month");
  const [crop, setCrop] = useState("All");
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [history, setHistory] = useState<{
    past: DraftField[][];
    fields: DraftField[];
    future: DraftField[][];
  }>({
    past: [],
    fields: [{ id: "first-field", name: "Field 1", closed: false, boundary: [], objects: [] }],
    future: [],
  });

  function changeFields(update: (fields: DraftField[]) => DraftField[]) {
    setHistory(({ past, fields }) => ({
      past: [...past.slice(-99), fields],
      fields: update(fields),
      future: [],
    }));
  }

  function undoFieldEdit() {
    setHistory((state) => {
      const fields = state.past.at(-1);
      return fields
        ? { past: state.past.slice(0, -1), fields, future: [state.fields, ...state.future] }
        : state;
    });
  }

  function redoFieldEdit() {
    setHistory((state) => {
      const [fields, ...future] = state.future;
      return fields ? { past: [...state.past, state.fields], fields, future } : state;
    });
  }

  if (inventoryOpen)
    return (
      <Suspense fallback={<main role="status">Loading inventory…</main>}>
        <Inventory onBack={() => setInventoryOpen(false)} />
      </Suspense>
    );
  if (editorOpen) {
    return (
      <Suspense
        fallback={
          <main className="content" role="status">
            Loading field editor…
          </main>
        }
      >
        <FieldEditor
          fields={history.fields}
          onChange={changeFields}
          undo={undoFieldEdit}
          redo={redoFieldEdit}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          onBack={() => setEditorOpen(false)}
        />
      </Suspense>
    );
  }
  const selected = fields.find((f) => f.id === selectedId) ?? fields[0]!;
  const visible = crop === "All" ? fields : fields.filter((f) => f.crop === crop);
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">
            <Sprout size={22} />
          </span>
          <span>
            farm<span className="brand-light">overseer</span>
          </span>
        </div>
        <div className="side-active">
          <Leaf size={18} /> Overview
        </div>
        <div className="side-note">
          <Sprout size={20} />
          <strong>A little more room to grow.</strong>
          <p>Your farm, all in one place.</p>
        </div>
      </aside>
      <main className="content">
        <header className="top">
          <div>
            <p className="eyebrow">FARM OVERSEER / OVERVIEW</p>
            <h1>
              Good morning, farmer <span>✳</span>
            </h1>
            <p className="muted">Here's a little look at your farm.</p>
          </div>
          <div className="overview-actions">
            <div className="sample">Sample data · not connected</div>
            <Button onClick={() => setInventoryOpen(true)}>Inventory</Button>
            <Button variant="outline" onClick={() => setEditorOpen(true)}>
              Open field editor
            </Button>
          </div>
        </header>
        <section className="intro">
          <div>
            <p className="eyebrow">YOUR FARM AT A GLANCE</p>
            <h2>Growing better, together.</h2>
            <p>A simple overview of your fields and how they're doing.</p>
          </div>
          <div className="intro-mark">
            <Sprout size={58} />
          </div>
        </section>
        <section className="stats" aria-label="Farm summary">
          <Card className="stat">
            <span className="stat-icon">
              <MapPin size={19} />
            </span>
            <div>
              <p>Total fields</p>
              <strong>{fields.length}</strong>
              <span>across your farm</span>
            </div>
          </Card>
          <Card className="stat">
            <span className="stat-icon amber">
              <Sprout size={19} />
            </span>
            <div>
              <p>Growing area</p>
              <strong>
                {fields.reduce((sum, f) => sum + f.area, 0)} <small>ha</small>
              </strong>
              <span>of sample farmland</span>
            </div>
          </Card>
          <Card className="stat">
            <span className="stat-icon blue">
              <Droplets size={19} />
            </span>
            <div>
              <p>Selected field</p>
              <strong>
                {selected.values[period].at(-1)}
                <small> / 100</small>
              </strong>
              <span>sample smart score</span>
            </div>
          </Card>
        </section>
        <div className="grid">
          <FieldMap
            selected={selected}
            onSelect={(id) => {
              setSelectedId(id);
              setCrop("All");
            }}
          />
          <ScoreChart field={selected} period={period} setPeriod={setPeriod} />
          <Card className="panel fields-panel">
            <div className="card-heading">
              <div>
                <p className="eyebrow">EXPLORE YOUR FARM</p>
                <h2>Your fields</h2>
              </div>
              <span className="subtle">{visible.length} shown</span>
            </div>
            <div className="filters" role="group" aria-label="Filter fields by crop">
              {["All", "Sunflower", "Wheat", "Grape"].map((c) => (
                <Button
                  key={c}
                  size="sm"
                  variant={crop === c ? "default" : "outline"}
                  aria-pressed={crop === c}
                  onClick={() => {
                    setCrop(c);
                    if (c !== "All") setSelectedId(fields.find((f) => f.crop === c)!.id);
                  }}
                >
                  {c}
                </Button>
              ))}
            </div>
            <div className="field-list">
              {visible.map((f) => (
                <button
                  type="button"
                  key={f.id}
                  className="field-row"
                  aria-pressed={selected.id === f.id}
                  onClick={() => setSelectedId(f.id)}
                >
                  <span className={`field-thumb thumb-${fields.indexOf(f)}`}>
                    <Sprout size={23} />
                  </span>
                  <span className="field-name">
                    <strong>{f.name}</strong>
                    <small>
                      {f.crop} · {f.area} ha
                    </small>
                  </span>
                  <span className="field-score">
                    {f.values[period].at(-1)}
                    <small>score</small>
                  </span>
                  <ArrowUpRight size={17} />
                </button>
              ))}
            </div>
          </Card>
          <Card className="panel details">
            <p className="eyebrow">SELECTED FIELD</p>
            <h2>{selected.name}</h2>
            <p className="muted">A closer look at this sample field.</p>
            <div className="detail-grid">
              <div>
                <span>Crop</span>
                <strong>{selected.crop}</strong>
              </div>
              <div>
                <span>Area</span>
                <strong>{selected.area} ha</strong>
              </div>
              <div>
                <span>Water status</span>
                <strong>{selected.water}</strong>
              </div>
            </div>
            <p className="disclaimer">These figures are examples, not live measurements.</p>
          </Card>
        </div>
        <footer>
          Made for the work that grows with you. <span>Farm Overseer · Demo</span>
        </footer>
      </main>
    </div>
  );
}
