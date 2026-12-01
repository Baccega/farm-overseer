import { useState, type FormEvent } from "react";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import InventoryMap from "./InventoryMap";
import { inventoryCategories, loadInventory, saveInventory, type InventoryItem } from "./inventory";
import "./inventory.css";

const units = { Tractor: "units", Equipment: "units", Fuel: "L", Fertilizer: "kg", Other: "units" };
function blank(): InventoryItem {
  return { id: "", name: "", category: "Tractor", quantity: 1, unit: "units", position: null };
}

export default function Inventory({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState(() => {
    try {
      return loadInventory();
    } catch {
      return null;
    }
  });
  const [draft, setDraft] = useState(blank);
  const [quantity, setQuantity] = useState("1");
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  function select(item: InventoryItem) {
    setDraft(item);
    setQuantity(String(item.quantity));
    setError("");
    setConfirmDelete(false);
  }

  function write(remove: boolean) {
    try {
      const latest = loadInventory();
      const original = items?.find((item) => item.id === draft.id);
      if (
        draft.id &&
        JSON.stringify(original) !== JSON.stringify(latest.find((item) => item.id === draft.id))
      ) {
        setItems(latest);
        select(blank());
        setError("This item changed in another tab. Select it again.");
        return;
      }
      const item = {
        ...draft,
        id: draft.id || crypto.getRandomValues(new Uint32Array(4)).join("-"),
        name: draft.name.trim(),
        unit: draft.unit.trim(),
        quantity: Number(quantity),
      };
      const next = remove
        ? latest.filter((row) => row.id !== draft.id)
        : draft.id
          ? latest.map((row) => (row.id === draft.id ? item : row))
          : [...latest, item];
      saveInventory(next);
      setItems(next);
      select(remove ? blank() : item);
    } catch {
      setError("Could not save inventory. Check the item values and browser storage.");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    write(false);
  }
  return (
    <main className="content inventory">
      <header className="top">
        <div>
          <p className="eyebrow">FARM OVERSEER</p>
          <h1>Inventory</h1>
          <p>Saved in this browser on this device.</p>
        </div>
        <Button variant="outline" onClick={onBack}>
          Back to overview
        </Button>
      </header>
      {items === null ? (
        <p role="alert">Inventory could not be read. Check browser storage and reopen inventory.</p>
      ) : (
        <>
          <div className="inventory-layout">
            <Card className="panel">
              <div className="card-heading">
                <h2>Stock register</h2>
                <Button variant="outline" onClick={() => select(blank())}>
                  New item
                </Button>
              </div>
              {!items.length && <p>Your stock register is empty.</p>}
              {items.map((item) => (
                <button
                  className="field-row"
                  type="button"
                  key={item.id}
                  aria-pressed={draft.id === item.id}
                  onClick={() => select(item)}
                >
                  <span className="field-name">
                    <strong>{item.name}</strong>
                    <small>
                      {item.category} · {item.position ? "On map" : "No position"}
                    </small>
                  </span>
                  <span>
                    {item.quantity} {item.unit}
                  </span>
                </button>
              ))}
            </Card>
            <Card className="panel">
              <h2>{draft.id ? "Edit item" : "Add item"}</h2>
              <form onSubmit={submit}>
                <label>
                  Name
                  <input
                    required
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </label>
                <label>
                  Category
                  <select
                    value={draft.category}
                    onChange={(e) => {
                      const category = inventoryCategories.find((c) => c === e.target.value)!;
                      setDraft({ ...draft, category, unit: units[category] });
                    }}
                  >
                    {inventoryCategories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Quantity
                  <input
                    required
                    type="number"
                    step="any"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </label>
                <label>
                  Unit
                  <input
                    required
                    value={draft.unit}
                    onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
                  />
                </label>
                <p>
                  {draft.position
                    ? draft.position.lat.toFixed(5) + ", " + draft.position.lng.toFixed(5)
                    : "No map position"}
                </p>
                {draft.position && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDraft({ ...draft, position: null })}
                  >
                    Clear position
                  </Button>
                )}
                <Button type="submit">Save item</Button>
                {draft.id && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => (confirmDelete ? write(true) : setConfirmDelete(true))}
                  >
                    {confirmDelete ? "Confirm deletion" : "Delete item"}
                  </Button>
                )}
                {confirmDelete && (
                  <Button type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>
                    Cancel deletion
                  </Button>
                )}
                {error && <p role="alert">{error}</p>}
              </form>
            </Card>
          </div>
          <Card className="panel">
            <h2>Inventory map</h2>
            <p>Click the map to set a position for the item, or select a pin to edit its record.</p>
            <InventoryMap
              items={items}
              position={draft.position}
              onPlace={(position) => setDraft({ ...draft, position })}
              onSelect={(id) => {
                const item = items.find((row) => row.id === id);
                if (item) select(item);
              }}
            />
          </Card>
        </>
      )}
    </main>
  );
}
