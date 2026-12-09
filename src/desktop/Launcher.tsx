import { playMotion } from "../motion/animate";
import { exitSurface, type Departure } from "../motion/exitSurface";
import { useLayoutEffect, useRef } from "react";
import { ArrowUpRight, LayoutGrid, X } from "lucide-react";
import { launchFrom } from "../windows/WorkspaceWindows";
import { apps, isRunnable } from "../registry/apps";
import { useDesktopStore } from "../state/desktopStore";
import "./controls.css";

export function Launcher() {
  const open = useDesktopStore((state) => state.launcherOpen);
  const dialog = useRef<HTMLDialogElement>(null);

  const animation = useRef<(() => void) | undefined>(undefined);
  const departure = useRef<Departure | undefined>(undefined);
  function closeVisual() {
    const el = dialog.current;
    if (!el?.open) return;
    departure.current = exitSurface(
      el,
      { opacity: 0, transform: "translateY(4px) scale(.99)" },
      animation.current,
    );
    el.close();
  }
  useLayoutEffect(() => {
    const el = dialog.current!;
    if (open) {
      const from = departure.current?.sample();
      departure.current?.stop();
      departure.current = undefined;
      animation.current?.();
      if (!el.open) el.showModal();
      const compact = matchMedia("(max-width:760px)").matches;
      const dock = document
        .querySelector(".dock-launch")
        ?.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      el.style.transformOrigin =
        compact || !dock
          ? "center bottom"
          : Math.max(
              0,
              Math.min(rect.width, dock.left + dock.width / 2 - rect.left),
            ) + "px bottom";
      animation.current = playMotion(
        el,
        [
          from ?? {
            opacity: 0.1,
            transform: compact
              ? "translateY(14px)"
              : "translateY(5px) scale(.97)",
          },
          { opacity: 1, transform: "none" },
        ],
        "enter",
      );
    } else closeVisual();
  }, [open]);
  useLayoutEffect(
    () => () => {
      animation.current?.();
      departure.current?.stop();
    },
    [],
  );
  return (
    <dialog
      ref={dialog}
      id="app-launcher"
      className="app-launcher"
      aria-labelledby="launcher-heading"
      onCancel={(event) => {
        event.preventDefault();
        useDesktopStore.getState().closeLauncher();
      }}
      onClick={(event) => {
        if (event.target === dialog.current)
          useDesktopStore.getState().closeLauncher();
      }}
    >
      <div className="launcher-panel">
        <header className="launcher-heading">
          <LayoutGrid size={18} aria-hidden="true" />
          <h2 id="launcher-heading">Applications</h2>
          <button
            type="button"
            className="frame-button"
            aria-label="Close launcher"
            onClick={() => useDesktopStore.getState().closeLauncher()}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        {(["Portfolio", "Workspace"] as const).map((group) => (
          <section key={group} className="launcher-group" aria-label={group}>
            <h3>{group}</h3>
            <ul>
              {apps
                .filter((app) => app.group === group)
                .map((app) => {
                  const { id, icon: Icon, label } = app;
                  return (
                    <li key={id}>
                      {isRunnable(app) ? (
                        <button
                          type="button"
                          className="launcher-row"
                          onClick={() => {
                            // Native close restores the launcher's invoker before the frame takes focus.
                            closeVisual();
                            launchFrom(id);
                          }}
                        >
                          <Icon size={19} aria-hidden="true" />
                          <span>{label}</span>
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </button>
                      ) : (
                        <div className="launcher-row launcher-planned">
                          <Icon size={19} aria-hidden="true" />
                          <span>{label}</span>
                          <small>
                            {id === "resume" ? "Unavailable" : "Planned"}
                          </small>
                        </div>
                      )}
                    </li>
                  );
                })}
            </ul>
          </section>
        ))}
      </div>
    </dialog>
  );
}
