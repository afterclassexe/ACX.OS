import { useLayoutEffect, useRef } from "react";
import { X, Info } from "lucide-react";
import { dismissNotice, useNotice } from "./store";
import { playMotion } from "../motion/animate";
import { exitSurface, type Departure } from "../motion/exitSurface";
export function Notifications() {
  const { message, sequence } = useNotice();
  const surface = useRef<HTMLElement>(null);
  const stop = useRef<(() => void) | undefined>(undefined);
  const departure = useRef<Departure | undefined>(undefined);
  const visible = !!message;
  useLayoutEffect(() => {
    if (visible && surface.current) {
      const from = departure.current?.sample();
      departure.current?.stop();
      departure.current = undefined;
      stop.current?.();
      stop.current = playMotion(
        surface.current,
        [
          from ?? { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        "enter",
      );
    }
  }, [visible]);
  useLayoutEffect(
    () => () => {
      stop.current?.();
      departure.current?.stop();
    },
    [],
  );
  function dismiss() {
    if (surface.current) {
      departure.current = exitSurface(
        surface.current,
        { opacity: 0, transform: "translateY(4px)" },
        stop.current,
      );
      if (surface.current.contains(document.activeElement)) {
        const next = document.querySelector<HTMLElement>(
          "[data-launcher-trigger]",
        );
        const title = document.querySelector<HTMLElement>(
          '.window-frame[data-active="true"]:not([hidden]) .drag-handle h2',
        );
        (title ?? next)?.focus({ preventScroll: true });
      }
    }
    dismissNotice();
  }
  return (
    <aside
      ref={surface}
      className="system-notice"
      aria-label="System notifications"
      data-visible={!!message}
    >
      {message && <Info size={16} aria-hidden="true" />}
      <span role="status" aria-live="polite">
        {message && <span key={sequence}>{message}</span>}
      </span>
      {message && (
        <button onClick={dismiss} aria-label="Dismiss notification">
          <X size={16} />
        </button>
      )}
    </aside>
  );
}
