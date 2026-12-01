export const inventoryCategories = ["Tractor", "Equipment", "Fuel", "Fertilizer", "Other"] as const;

export interface InventoryItem {
  id: string;
  name: string;
  category: (typeof inventoryCategories)[number];
  quantity: number;
  unit: string;
  position: { lat: number; lng: number } | null;
}

const storageKey = "farm-overseer.inventory.v1";

function isPosition(value: unknown): boolean {
  if (value === null) return true;
  if (typeof value !== "object" || Array.isArray(value)) return false;
  const { lat, lng } = value as Record<string, unknown>;
  return (
    typeof lat === "number" &&
    Number.isFinite(lat) &&
    Math.abs(lat) <= 90 &&
    typeof lng === "number" &&
    Number.isFinite(lng) &&
    Math.abs(lng) <= 180
  );
}

function isItem(value: unknown): value is InventoryItem {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    item.id.trim().length > 0 &&
    typeof item.name === "string" &&
    item.name.trim().length > 0 &&
    typeof item.category === "string" &&
    inventoryCategories.some((category) => category === item.category) &&
    typeof item.quantity === "number" &&
    Number.isFinite(item.quantity) &&
    item.quantity >= 0 &&
    typeof item.unit === "string" &&
    item.unit.trim().length > 0 &&
    isPosition(item.position)
  );
}

function validateInventory(value: unknown): asserts value is InventoryItem[] {
  if (
    !Array.isArray(value) ||
    !value.every(isItem) ||
    new Set(value.map((item) => item.id)).size !== value.length
  ) {
    throw new Error("Invalid local inventory data");
  }
}

export function loadInventory(): InventoryItem[] {
  const stored = localStorage.getItem(storageKey);
  if (stored === null) return [];
  const items: unknown = JSON.parse(stored);
  validateInventory(items);
  return items;
}

export function saveInventory(items: InventoryItem[]): void {
  validateInventory(items);
  localStorage.setItem(storageKey, JSON.stringify(items));
}
