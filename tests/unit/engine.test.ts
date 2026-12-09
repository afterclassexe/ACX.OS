import { describe, expect, it } from "vitest";
import {
  activeId,
  emptySession,
  transition,
  type WindowAction,
} from "../../src/windows/engine";
import { clampRect, moveRect, resizeRect } from "../../src/windows/geometry";

type Id = "a" | "b" | "c";
const bounds = { width: 1100, height: 750 };
const minSize = { width: 260, height: 180 };
const defaultSize = { width: 620, height: 420 };
const launch = (id: Id): WindowAction<Id> => ({
  type: "launch",
  id,
  defaultSize,
  minSize,
  bounds,
});
function run(...actions: WindowAction<Id>[]) {
  return actions.reduce(transition<Id>, emptySession<Id>());
}

describe("window session", () => {
  it("centers the first window and makes repeated active launches idempotent", () => {
    const state = run(launch("a"));
    expect(state.windows.a?.normalRect).toEqual({
      x: 240,
      y: 165,
      ...defaultSize,
    });
    expect(transition(state, launch("a"))).toBe(state);
    expect(state.order).toEqual(["a"]);
  });
  it("opens distinct windows and changes stacking without rebuilding the records", () => {
    const before = run(launch("a"), launch("b"), launch("c"));
    const after = transition(before, { type: "focus", id: "a" });
    expect(before.order).toEqual(["a", "b", "c"]);
    expect(after.order).toEqual(["b", "c", "a"]);
    expect(activeId(after)).toBe("a");
    expect(after.windows).toBe(before.windows);
    expect(after.windows.b?.normalRect.x).toBeGreaterThan(
      after.windows.a!.normalRect.x,
    );
  });
  it("preserves normal bounds across maximize, minimize, reveal and restore", () => {
    const rect = { x: 26, y: 34, width: 714, height: 533 };
    const hidden = run(
      launch("a"),
      launch("b"),
      { type: "geometry", id: "b", rect, bounds },
      { type: "toggleMaximize", bounds, id: "b" },
      { type: "minimize", id: "b" },
    );
    expect(activeId(hidden)).toBe("a");
    expect(transition(hidden, { type: "focus", id: "b" })).toBe(hidden);
    const shown = transition(hidden, launch("b"));
    expect(shown.windows.b).toMatchObject({
      minimized: false,
      maximized: true,
      normalRect: rect,
    });
    expect(activeId(shown)).toBe("b");
    expect(
      transition(shown, {
        type: "geometry",
        id: "b",
        rect: { ...rect, x: 0 },
        bounds,
      }),
    ).toBe(shown);
    const restored = transition(shown, {
      type: "toggleMaximize",
      bounds,
      id: "b",
    });
    expect(restored.windows.b).toMatchObject({
      minimized: false,
      maximized: false,
      normalRect: rect,
    });
  });
  it("closing selects the frontmost remaining visible app or the desktop", () => {
    const before = run(launch("a"), launch("b"), launch("c"), {
      type: "minimize",
      id: "b",
    });
    const after = transition(before, { type: "close", id: "c" });
    expect(after.windows.c).toBeUndefined();
    expect(after.order).toEqual(["a", "b"]);
    expect(activeId(after)).toBe("a");
    expect(activeId(transition(after, { type: "close", id: "a" }))).toBeNull();
  });
  it("relaunches a closed app with a new record and its default size", () => {
    const first = run(launch("a"), { type: "toggleMaximize", bounds, id: "a" });
    const reopened = transition(
      transition(first, { type: "close", id: "a" }),
      launch("a"),
    );
    expect(reopened.windows.a).not.toBe(first.windows.a);
    expect(reopened.windows.a).toMatchObject({
      minimized: false,
      maximized: false,
      normalRect: defaultSize,
    });
  });
  it("reflows floating rectangles and preserves identity when nothing changes", () => {
    const before = run(launch("a"), launch("b"));
    expect(transition(before, { type: "reflow", bounds })).toBe(before);
    const after = transition(before, {
      type: "reflow",
      bounds: { width: 500, height: 330 },
    });
    expect(after.order).toBe(before.order);
    expect(after.windows.a?.normalRect).toEqual({
      x: 0,
      y: 0,
      width: 500,
      height: 330,
    });
    expect(before.windows.a?.normalRect.width).toBe(defaultSize.width);
  });
  it("treats delayed operations for already closed windows as no-ops", () => {
    const state = emptySession<Id>();
    for (const type of ["close", "minimize", "focus"] as const) {
      expect(transition(state, { type, id: "a" })).toBe(state);
    }
    expect(
      transition(state, {
        type: "geometry",
        id: "a",
        bounds,
        rect: { x: 0, y: 0, ...defaultSize },
      }),
    ).toBe(state);
  });
  it("keeps a maximized app's normal bounds until restore into the current workspace", () => {
    const maximized = run(launch("a"), {
      type: "toggleMaximize",
      id: "a",
      bounds,
    });
    const small = { width: 450, height: 300 };
    const resized = transition(maximized, { type: "reflow", bounds: small });
    expect(resized).toBe(maximized);
    const restoredSmall = transition(resized, {
      type: "toggleMaximize",
      id: "a",
      bounds: small,
    });
    expect(restoredSmall.windows.a?.normalRect).toEqual({
      x: 0,
      y: 0,
      ...small,
    });
    const restoredLarge = transition(resized, {
      type: "toggleMaximize",
      id: "a",
      bounds,
    });
    expect(restoredLarge.windows.a?.normalRect).toEqual(
      maximized.windows.a?.normalRect,
    );
  });
});

describe("workspace geometry", () => {
  const start = { x: 25, y: 50, width: 450, height: 240 };
  it("clamps movement to both edges without changing window size", () => {
    expect(moveRect(start, -800, 1500, bounds)).toEqual({
      ...start,
      x: 0,
      y: 510,
    });
    expect(moveRect(start, 1600, -300, bounds)).toEqual({
      ...start,
      x: 650,
      y: 0,
    });
  });
  it("keeps the opposite corner fixed during resize at either limit", () => {
    expect(resizeRect(start, 3000, 3000, bounds, minSize)).toEqual({
      ...start,
      width: 1075,
      height: 700,
    });
    expect(resizeRect(start, -500, -500, bounds, minSize)).toEqual({
      ...start,
      ...minSize,
    });
  });
  it("fits the entire workspace when even minimum dimensions cannot fit", () => {
    expect(clampRect(start, { width: 160, height: 100 }, minSize)).toEqual({
      x: 0,
      y: 0,
      width: 160,
      height: 100,
    });
  });
});
