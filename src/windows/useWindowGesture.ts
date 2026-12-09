import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { moveRect, resizeRect, type Rect, type Size } from "./geometry";
type Mode = "move" | "resize";
interface Gesture {
  mode: Mode;
  id: number;
  x: number;
  y: number;
  handle: HTMLElement;
  start: Rect;
  next: Rect;
  frame: number | null;
}
export function useWindowGesture(
  rect: Rect | undefined,
  bounds: Size,
  min: Size,
  enabled: boolean,
  commit: (rect: Rect) => void,
) {
  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<Rect | null>(null);
  function finish() {
    const current = gesture.current;
    if (!current) return;
    gesture.current = null;
    if (current.frame !== null) cancelAnimationFrame(current.frame);
    if (current.handle.hasPointerCapture(current.id))
      current.handle.releasePointerCapture(current.id);
    setPreview(null);
  }
  useLayoutEffect(() => finish, [rect, bounds, enabled]);
  function position(current: Gesture, event: PointerEvent) {
    const dx = event.clientX - current.x,
      dy = event.clientY - current.y;
    return current.mode === "move"
      ? moveRect(current.start, dx, dy, bounds)
      : resizeRect(current.start, dx, dy, bounds, min);
  }
  function handlers(mode: Mode) {
    return {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (
          !enabled ||
          !rect ||
          gesture.current ||
          event.button !== 0 ||
          !event.isPrimary
        )
          return;
        event.preventDefault();
        const handle = event.currentTarget;
        handle.setPointerCapture(event.pointerId);
        gesture.current = {
          mode,
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          handle,
          start: rect,
          next: rect,
          frame: null,
        };
      },
      onPointerMove: (event: PointerEvent) => {
        const current = gesture.current;
        if (!current || current.id !== event.pointerId) return;
        current.next = position(current, event);
        if (current.frame === null)
          current.frame = requestAnimationFrame(() => {
            current.frame = null;
            setPreview(current.next);
          });
      },
      onPointerUp: (event: PointerEvent) => {
        const current = gesture.current;
        if (!current || current.id !== event.pointerId) return;
        const final = position(current, event);
        finish();
        commit(final);
      },
      onPointerCancel: (event: PointerEvent) => {
        if (gesture.current?.id === event.pointerId) finish();
      },
      onLostPointerCapture: (event: PointerEvent) => {
        if (gesture.current?.id === event.pointerId) finish();
      },
    };
  }
  return { preview, handlers };
}
