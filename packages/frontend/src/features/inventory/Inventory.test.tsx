import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vite-plus/test";
import App from "../../App";
import { loadInventory } from "./inventory";

it("adds unplaced stock, sets and clears its pin, then deletes the item", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(screen.getByRole("button", { name: "Inventory" }));
  await user.type(await screen.findByLabelText("Name"), "Diesel");
  await user.selectOptions(screen.getByLabelText("Category"), "Fuel");
  const save = screen.getByRole("button", { name: "Save item" });
  await user.click(save);
  expect(loadInventory()[0]).toMatchObject({ name: "Diesel", unit: "L", position: null });
  fireEvent.click(screen.getByRole("region", { name: "Inventory map" }), {
    clientX: 10,
    clientY: 10,
  });
  await user.click(save);
  expect(loadInventory()[0]?.position).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Clear position" }));
  await user.click(save);
  expect(loadInventory()[0]?.position).toBeNull();
  await user.click(screen.getByRole("button", { name: "Delete item" }));
  await user.click(screen.getByRole("button", { name: "Confirm deletion" }));
  expect(loadInventory()).toEqual([]);
});
