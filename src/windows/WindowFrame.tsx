import { useRef, useState, type ReactNode } from "react";
import { Copy, Minus, Square, X, Move } from "lucide-react";
import type { RunningApp } from "../registry/apps";
import { useDesktopStore } from "../state/desktopStore";
import { activeId } from "./engine";
import type { Rect } from "./geometry";
import { useWindowGesture } from "./useWindowGesture";
import "../desktop/controls.css";
import { useWindowMotion } from "./useWindowMotion";
import "./window-motion.css";
export function WindowFrame({
  app,
  children,
}: {
  app: RunningApp;
  children: ReactNode;
}) {
  const { id, label } = app;
  const record = useDesktopStore((s) => s.session.windows[id]);
  const bounds = useDesktopStore((s) => s.bounds);
  const compact = useDesktopStore((s) => s.compact);
  const active = useDesktopStore((s) => activeId(s.session) === id);
  const index = useDesktopStore((s) => s.session.order.indexOf(id));
  const launcher = useDesktopStore((s) => s.launcherOpen);
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hidden = !record || record.minimized || (compact && !active);
  const floating = !!record && !record.maximized && !compact;
  const editable = floating && !hidden && active && !launcher;
  const store = useDesktopStore.getState;
  const commit = (rect: Rect) => store().commit(id, rect);
  const gesture = useWindowGesture(
    record?.normalRect,
    bounds,
    app.minSize,
    floating && !hidden && !launcher,
    commit,
  );
  const motion = useWindowMotion(id, label, record, hidden, compact, bounds);
  if (!record) return motion.present(null);
  const rect = gesture.preview ?? record.normalRect;
  function closeEditor() {
    setEditing(false);
    editButton.current?.focus();
  }
  return motion.present(
    <section
      className="window-frame"
      ref={motion.frame}
      data-window={id}
      data-active={active && !launcher}
      data-maximized={record.maximized}
      hidden={hidden}
      aria-labelledby={id + "-window-title"}
      onFocusCapture={() => store().focus(id)}
      onPointerDownCapture={(e) => {
        if (!active) store().focus(id);
        if ((e.target as Element).closest(".drag-handle,.resize-handle")) {
          motion.cancel();
          heading.current?.focus({ preventScroll: true });
        }
      }}
      style={{
        left: floating ? rect.x : 0,
        top: floating ? rect.y : 0,
        width: floating ? rect.width : "100%",
        height: floating ? rect.height : "100%",
        zIndex: index + 1,
      }}
    >
      <div className="window-surface" ref={motion.surface}>
        <header className="frame-titlebar">
          <div
            className="drag-handle"
            data-draggable={floating}
            {...gesture.handlers("move")}
          >
            <app.icon size={17} />
            <h2 id={id + "-window-title"} ref={heading} tabIndex={-1}>
              {label}
            </h2>
          </div>
          <div className="frame-actions">
            {floating && (
              <button
                className="frame-button"
                ref={editButton}
                aria-expanded={editing && editable}
                aria-label={"Move or resize " + label}
                title="Move or resize"
                onClick={() => setEditing((value) => !value)}
              >
                <Move size={16} />
              </button>
            )}
            <button
              className="frame-button"
              aria-label={"Minimize " + label}
              title="Minimize"
              onClick={() => {
                setEditing(false);
                store().dismiss(id, "minimize");
              }}
            >
              <Minus size={17} />
            </button>
            {!compact && (
              <button
                className="frame-button"
                aria-label={
                  record.maximized
                    ? "Restore " + label + " size"
                    : "Maximize " + label
                }
                title={record.maximized ? "Restore size" : "Maximize"}
                onClick={() => {
                  setEditing(false);
                  store().toggleMaximize(id);
                }}
              >
                {record.maximized ? <Copy size={15} /> : <Square size={14} />}
              </button>
            )}
            <button
              className="frame-button frame-close"
              aria-label={"Close " + label}
              title="Close"
              onClick={() => {
                setEditing(false);
                store().dismiss(id, "close");
              }}
            >
              <X size={17} />
            </button>
          </div>
        </header>
        {editing && editable && (
          <form
            className="geometry-form"
            aria-label={"Window geometry for " + label}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                closeEditor();
              }
            }}
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              commit({
                x: Number(data.get("x")),
                y: Number(data.get("y")),
                width: Number(data.get("width")),
                height: Number(data.get("height")),
              });
              closeEditor();
            }}
          >
            {(["x", "y", "width", "height"] as const).map((key) => (
              <label key={key}>
                {key}
                <input
                  type="number"
                  name={key}
                  step="any"
                  defaultValue={rect[key]}
                  required
                />
              </label>
            ))}
            <button>Apply</button>
          </form>
        )}
        <div className="frame-content">{children}</div>
        {floating && (
          <div
            aria-hidden="true"
            className="resize-handle"
            {...gesture.handlers("resize")}
          />
        )}
      </div>
    </section>,
  );
}
