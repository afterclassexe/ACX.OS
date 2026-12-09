import { afterEach, it, expect, vi } from "vitest";
import { cancelMotion, playMotion } from "../../src/motion/animate";
function harness(reduced = false) {
  vi.stubGlobal("document", {
    documentElement: { dataset: { motion: reduced ? "reduce" : "system" } },
  });
  vi.stubGlobal("getComputedStyle", () => ({
    getPropertyValue: (key: string) =>
      key.startsWith("--duration") ? "150ms" : "ease-out",
  }));
  const handle = { cancel: vi.fn(), onfinish: null as (() => void) | null };
  const el = { animate: vi.fn(() => handle) };
  return { el: el as unknown as HTMLElement, handle, animate: el.animate };
}
afterEach(() => {
  cancelMotion();
  vi.unstubAllGlobals();
});
it("completes synchronously under reduced motion", () => {
  const { el, animate } = harness(true);
  const end = vi.fn();
  playMotion(el, [], "enter", end)();
  expect(animate).not.toHaveBeenCalled();
  expect(end).toHaveBeenCalledOnce();
});
it("releases each visual once even after interruption or stale callbacks", () => {
  const { el, handle } = harness();
  const end = vi.fn();
  const stop = playMotion(el, [], "exit", end);
  const finish = handle.onfinish!;
  cancelMotion();
  stop();
  finish();
  expect(end).toHaveBeenCalledOnce();
  expect(handle.cancel).toHaveBeenCalledOnce();
});
it("removes finished animations from the cancellation registry", () => {
  const { el, handle } = harness();
  playMotion(el, [], "spatial");
  handle.onfinish!();
  cancelMotion();
  expect(handle.cancel).toHaveBeenCalledOnce();
});
