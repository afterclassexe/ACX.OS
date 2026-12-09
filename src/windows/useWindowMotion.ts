import {
  Component,
  createElement,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import type { AppId } from "../registry/apps";
import { motionAllowed, playMotion } from "../motion/animate";
import type { Size } from "./geometry";
import type { WindowRecord } from "./engine";

interface Presentation {
  id: AppId;
  label: string;
  record: WindowRecord | undefined;
  hidden: boolean;
  compact: boolean;
  bounds: Size;
  frame: RefObject<HTMLElement | null>;
  surface: RefObject<HTMLDivElement | null>;
  children?: ReactNode;
}

interface PaintedBox {
  rect: DOMRect;
  opacity: number;
  zIndex: string;
  layer: HTMLElement;
}

// Both the live surface and its exit shell have a top-left transform origin.
function mapBox(from: DOMRect, to: DOMRect) {
  return `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
}

function dockRect(id: AppId) {
  const target = document.querySelector<HTMLElement>(`[data-dock-app="${id}"]`);
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const dock = target.parentElement?.getBoundingClientRect();
  if (
    rect.width &&
    rect.height &&
    dock &&
    rect.right > dock.left &&
    rect.left < dock.right
  )
    return rect;
}

function exitShell(box: PaintedBox, label: string) {
  const ghost = document.createElement("div");
  ghost.className = "window-exit-shell";
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  const title = document.createElement("span");
  title.textContent = label;
  ghost.append(title);
  const origin = box.layer.getBoundingClientRect();
  Object.assign(ghost.style, {
    left: box.rect.left - origin.left + "px",
    top: box.rect.top - origin.top + "px",
    width: box.rect.width + "px",
    height: box.rect.height + "px",
    zIndex: box.zIndex,
  });
  box.layer.append(ghost);
  return ghost;
}

function sameWorkspace(a: Presentation, b: Presentation) {
  return a.compact === b.compact && a.bounds === b.bounds;
}

// React's pre-mutation snapshot can still measure a paused or moving surface
// before maximize changes its layout, minimize hides it, or close unmounts it.
class WindowPresentation extends Component<
  Presentation,
  object,
  PaintedBox | null
> {
  private stop?: () => void;
  private ghost?: HTMLElement;

  cancel() {
    this.stop?.();
    this.stop = undefined;
  }

  getSnapshotBeforeUpdate(prior: Presentation): PaintedBox | null {
    const next = this.props;
    if (!sameWorkspace(prior, next) || !motionAllowed()) return null;
    if (
      prior.hidden === next.hidden &&
      prior.record?.maximized === next.record?.maximized
    )
      return null;
    const frame = prior.frame.current;
    const moving = this.ghost ?? (!prior.hidden ? prior.surface.current : null);
    const layer = (this.ghost ?? frame)?.parentElement;
    if (!moving || !layer) return null;
    return {
      rect: moving.getBoundingClientRect(),
      opacity: Number(getComputedStyle(moving).opacity),
      layer,
      zIndex: (this.ghost ?? frame)?.style.zIndex || "1",
    };
  }

  componentDidUpdate(
    prior: Presentation,
    _state: object,
    painted: PaintedBox | null,
  ) {
    const { record, hidden, compact, id, label, frame, surface } = this.props;
    if (
      sameWorkspace(prior, this.props) &&
      prior.record === record &&
      prior.hidden === hidden
    )
      return;
    this.cancel();
    if (!sameWorkspace(prior, this.props) || !motionAllowed()) return;

    if (hidden) {
      if (prior.hidden || !painted || (record && !record.minimized)) return;
      const dock = record?.minimized && !compact ? dockRect(id) : undefined;
      const ghost = exitShell(painted, label);
      this.ghost = ghost;
      this.stop = playMotion(
        ghost,
        [
          { opacity: painted.opacity, transform: "none" },
          {
            opacity: 0,
            transform: dock
              ? mapBox(painted.rect, dock)
              : "translateY(4px) scale(.98)",
          },
        ],
        dock ? "spatial" : "exit",
        () => {
          ghost.remove();
          this.ghost = undefined;
          this.stop = undefined;
        },
      );
      return;
    }

    const resizing = !compact && prior.record?.maximized !== record?.maximized;
    if (!prior.hidden && !resizing) return;
    const plane = surface.current;
    const target = frame.current?.getBoundingClientRect();
    if (!plane || !target?.width || !target.height) return;
    const dock = prior.record?.minimized && !compact ? dockRect(id) : undefined;
    const origin = painted?.rect ?? dock;
    let transform = "translateY(6px) scale(.985)";
    if (origin) transform = mapBox(target, origin);
    else if (compact)
      transform = prior.record ? "translateX(8px)" : "translateY(8px)";
    this.stop = playMotion(
      plane,
      [
        { transform, opacity: painted?.opacity ?? (dock ? 0.25 : 0.75) },
        { transform: "none", opacity: 1 },
      ],
      dock || (!prior.hidden && resizing) ? "spatial" : "enter",
      () => {
        this.stop = undefined;
      },
    );
  }

  componentWillUnmount() {
    this.cancel();
  }

  render() {
    return this.props.children;
  }
}

export function useWindowMotion(
  id: AppId,
  label: string,
  record: WindowRecord | undefined,
  hidden: boolean,
  compact: boolean,
  bounds: Size,
) {
  const frame = useRef<HTMLElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const presentation = useRef<WindowPresentation>(null);
  return {
    frame,
    surface,
    cancel: () => presentation.current?.cancel(),
    present: (children: ReactNode) =>
      createElement(
        WindowPresentation,
        {
          ref: presentation,
          id,
          label,
          record,
          hidden,
          compact,
          bounds,
          frame,
          surface,
        },
        children,
      ),
  };
}
