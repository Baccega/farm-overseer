import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import App from "../../App";

vi.hoisted(() => {
  // Leaflet checks for this browser API before it enables its SVG renderer.
  Object.defineProperty(SVGSVGElement.prototype, "createSVGRect", {
    configurable: true,
    value: () => ({}),
  });
});

describe("field editor", () => {
  it("draws a field, places a pole, generates plants, and keeps the draft during navigation", async () => {
    const width = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(640);
    const height = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(480);
    const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    onTestFinished(() => {
      width.mockRestore();
      height.mockRestore();
      scroll.mockRestore();
    });
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: "Open field editor" }));
    const map = await screen.findByRole("region", { name: "Field map canvas" });
    expect(await within(map).findByRole("link", { name: "Esri World Imagery" })).toBeTruthy();

    const fetchPlace = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({
        features: [{ geometry: { coordinates: [11.16, 46.67] }, properties: { name: "Merano" } }],
      }),
    );
    onTestFinished(() => fetchPlace.mockRestore());
    const search = screen.getByRole("searchbox", { name: "Go to" });
    await user.type(search, "Merano");
    await user.click(screen.getByRole("button", { name: "Go" }));
    await user.click(await screen.findByRole("button", { name: "Merano" }));
    expect(fetchPlace).toHaveBeenCalledOnce();
    await user.clear(search);
    await user.type(search, "46.67, 11.16");
    await user.click(screen.getByRole("button", { name: "Go" }));
    await user.click(screen.getByRole("button", { name: "Boundary" }));
    map.focus();
    fireEvent.keyDown(map, { key: " ", code: "Space" });
    expect(map.classList.contains("field-map-space")).toBe(true);
    fireEvent.click(map, { clientX: 10, clientY: 10 });
    expect(within(map).queryByRole("button", { name: "Boundary corner 1" })).toBeNull();
    fireEvent.keyUp(map, { key: " ", code: "Space" });

    for (const [clientX, clientY] of [
      [20, 20],
      [70, 20],
      [70, 70],
      [20, 70],
    ]) {
      fireEvent.click(map, { clientX, clientY });
    }
    await user.click(screen.getByRole("button", { name: "Close boundary" }));
    await user.click(screen.getByRole("button", { name: "Pole" }));
    fireEvent.click(map, { clientX: 44, clientY: 44 });
    const pole = within(map).getByRole("button", { name: "Pole 1", pressed: true });
    const guide = () => map.querySelector('path[stroke="#8b28b5"]');
    fireEvent.mouseDown(pole, { clientX: 44, clientY: 44, which: 1 });
    fireEvent.mouseMove(map, { clientX: 23, clientY: 46 });
    expect(guide()).toBeTruthy();
    fireEvent.keyDown(map, { key: "Control" });
    expect(guide()).toBeNull();
    fireEvent.keyUp(map, { key: "Control" });
    expect(guide()).toBeTruthy();
    fireEvent.mouseUp(map, { clientX: 23, clientY: 46 });
    expect(guide()).toBeNull();

    await user.click(screen.getByRole("button", { name: "Start grid" }));
    for (const [clientX, clientY] of [
      [22, 23],
      [67, 23],
      [52, 67],
    ]) {
      fireEvent.click(map, { clientX, clientY });
    }
    const plants = () => within(map).queryAllByRole("button", { name: /^Plant \d+$/ });
    const count = plants().length;
    expect(count).toBeGreaterThan(3);
    await user.keyboard("{Control>}z{/Control}");
    expect(plants()).toHaveLength(0);
    await user.keyboard("{Control>}{Shift>}Z{/Shift}{/Control}");
    expect(plants()).toHaveLength(count);
    await user.click(screen.getByRole("button", { name: "Undo" }));
    expect(plants()).toHaveLength(0);
    await user.keyboard("{Control>}y{/Control}");
    expect(plants()).toHaveLength(count);

    await user.click(screen.getByRole("button", { name: "Add field" }));
    expect(within(map).queryByRole("button", { name: "Pole 1" })).toBeNull();
    await user.selectOptions(screen.getByLabelText("Draft field"), "first-field");
    expect(within(map).getByRole("button", { name: "Pole 1" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Back to overview" }));
    await user.click(screen.getByRole("button", { name: "Open field editor" }));
    expect(await screen.findByRole("button", { name: "Pole 1" })).toBeTruthy();
  });
});
