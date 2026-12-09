import { runnableApps, type RunningApp } from "../registry/apps";
import { useDesktopStore } from "../state/desktopStore";
import { activeId } from "../windows/engine";
import { launchFrom } from "../windows/WorkspaceWindows";
function DockApp({ app }: { app: RunningApp }) {
  const status = useDesktopStore((s) => {
    const record = s.session.windows[app.id];
    if (!record) return "closed";
    if (record.minimized) return "minimized";
    return activeId(s.session) === app.id ? "visible" : "running";
  });
  if (app.id !== "about" && status === "closed") return null;
  return (
    <button
      className={"dock-about " + status}
      data-dock-app={app.id}
      title={app.label}
      aria-label={app.label + ", " + status}
      onClick={(event) => launchFrom(app.id, event.currentTarget)}
    >
      <app.icon />
      <span>{app.label}</span>
    </button>
  );
}
export function DockApps() {
  return runnableApps.map((app) => <DockApp app={app} key={app.id} />);
}
