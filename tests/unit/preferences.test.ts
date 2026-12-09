import { describe, it, expect, vi } from "vitest";
import { defaults, validate, reducedMotion } from "../../src/preferences/model";
import {
  preferenceStorage,
  preferenceKey,
} from "../../src/preferences/storage";
import { createPreferences } from "../../src/preferences/store";
function memory(raw?: string) {
  const records = new Map([["other", "keep"]]);
  if (raw) records.set(preferenceKey, raw);
  const adapter = preferenceStorage(() => ({
    getItem: (k) => records.get(k) ?? null,
    setItem: (k, v) => {
      records.set(k, v);
    },
    removeItem: (k) => {
      records.delete(k);
    },
  }));
  return { records, adapter };
}
describe("visitor preferences", () => {
  it.each([
    undefined,
    "{",
    "null",
    "42",
    '{"version":9,"values":{"accent":"jade"}}',
  ])("defaults on unreadable or unsupported record %s", (raw) => {
    expect(memory(raw).adapter.read()).toEqual(defaults);
  });
  it("recovers invalid fields individually and ignores unknown keys", () => {
    expect(
      validate({
        accent: "blue",
        wallpaper: "__proto__",
        motion: "full",
        windows: ["about"],
      }),
    ).toEqual({ ...defaults, accent: "blue" });
    expect(validate({ accent: ["blue"] })).toEqual(defaults);
  });
  it("persists only validated values and resets only its own key", () => {
    const { adapter, records } = memory();
    const announce = vi.fn(),
      store = createPreferences(adapter, announce);
    store
      .getState()
      .change({ wallpaper: "tide", accent: "jade", motion: "reduce" });
    expect(JSON.parse(records.get(preferenceKey)!)).toEqual({
      version: 1,
      values: { wallpaper: "tide", accent: "jade", motion: "reduce" },
    });
    expect(createPreferences(adapter, announce).getState().values).toEqual(
      store.getState().values,
    );
    store.getState().reset();
    expect(store.getState().values).toEqual(defaults);
    expect([...records]).toEqual([["other", "keep"]]);
    expect(announce).toHaveBeenCalledWith("Preferences restored to defaults.");
  });
  it("continues in memory when storage access or writes fail", () => {
    const announce = vi.fn();
    for (const access of [
      () => {
        throw Error("blocked");
      },
      () => ({
        getItem: () => null,
        setItem: () => {
          throw Error("quota");
        },
        removeItem: () => {
          throw Error("denied");
        },
      }),
    ]) {
      const s = createPreferences(preferenceStorage(access), announce);
      s.getState().change({ accent: "blue" });
      expect(s.getState().values.accent).toBe("blue");
      expect(announce).toHaveBeenCalledWith(
        expect.stringContaining("Local saving failed"),
      );
      s.getState().reset();
      expect(s.getState().values).toEqual(defaults);
    }
  });
  it("resolves motion without overriding an OS reduction", () => {
    expect(reducedMotion("system", false)).toBe(false);
    expect(reducedMotion("system", true)).toBe(true);
    expect(reducedMotion("reduce", false)).toBe(true);
  });
});
