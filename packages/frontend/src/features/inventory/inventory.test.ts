import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { loadInventory, saveInventory, type InventoryItem } from "./inventory";

const item: InventoryItem = {
  id: "tractor-1",
  name: "Tractor",
  category: "Tractor",
  quantity: 1,
  unit: "item",
  position: { lat: 46, lng: 11 },
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("local inventory", () => {
  it("starts empty and persists items including optional positions", () => {
    expect(loadInventory()).toEqual([]);
    const items = [item, { ...item, id: "fuel-1", category: "Fuel" as const, position: null }];
    saveInventory(items);
    expect(loadInventory()).toEqual(items);
  });

  it("rejects invalid records without replacing saved records", () => {
    saveInventory([item]);
    for (const invalid of [
      { ...item, name: " " },
      { ...item, category: "Unknown" },
      { ...item, quantity: -1 },
      { ...item, quantity: NaN },
      { ...item, position: { lat: 91, lng: 0 } },
    ]) {
      expect(() => saveInventory([invalid as InventoryItem])).toThrow();
    }
    expect(() => saveInventory([item, item])).toThrow();
    expect(loadInventory()).toEqual([item]);
  });

  it("reports malformed or invalid stored data", () => {
    vi.spyOn(Storage.prototype, "getItem")
      .mockReturnValueOnce("{")
      .mockReturnValueOnce('[{"id":"bad"}]');
    expect(() => loadInventory()).toThrow();
    expect(() => loadInventory()).toThrow();
  });

  it("reports storage read and write failures", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("read failed");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("write failed");
    });
    expect(() => loadInventory()).toThrow("read failed");
    expect(() => saveInventory([item])).toThrow("write failed");
  });
});
