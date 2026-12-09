import type { MouseEvent } from "react";
import {
  BookUser,
  ArrowUpRight,
  FolderOpen,
  Grid2X2,
  Layers2,
  Map,
  Github,
} from "lucide-react";
import { profile } from "../content/profile";
import { useStore } from "zustand";
import { preferences } from "../preferences/store";
import { wallpapers } from "../preferences/model";
import { Notifications } from "../notifications/Notifications";
import { DockApps } from "./DockApps";
import { useDesktopStore } from "../state/desktopStore";
import { launchFrom, WorkspaceWindows } from "../windows/WorkspaceWindows";
import { Launcher } from "./Launcher";
import { BrandMark } from "./BrandMark";
import { Wallpaper } from "../motion/Wallpaper";
import { Clock } from "./Clock";
export default function Desktop() {
  const wallpaper = useStore(preferences, (s) => s.values.wallpaper);
  const count = useDesktopStore((s) => s.session.order.length);
  const launch = (event: MouseEvent<HTMLButtonElement>) =>
    launchFrom("about", event.currentTarget);
  function open(event: MouseEvent<HTMLButtonElement>) {
    // WebKit does not focus a pointer-activated button before showModal().
    event.currentTarget.focus({ preventScroll: true });
    useDesktopStore.getState().openLauncher();
  }
  const launcherOpen = useDesktopStore((s) => s.launcherOpen);
  return (
    <main className="os">
      <header className="statusbar">
        <div className="brand">
          <BrandMark />
          <strong>
            ACX<span>.OS</span>
          </strong>
        </div>
        <span className="status-divider" />
        <span className="workspace-name">
          <i />
          Desktop
        </span>
        <div className="status-right">
          <Clock />
          <span className="status-divider" />
          <button
            className="bar-apps"
            onClick={open}
            data-launcher-trigger
            aria-haspopup="dialog"
            aria-expanded={launcherOpen}
          >
            <Grid2X2 size={15} /> Apps
          </button>
        </div>
      </header>
      <section className="workspace" aria-label="Desktop workspace">
        <Wallpaper id={wallpaper} />

        <div className="intro">
          <p className="eyebrow">
            <span className="orange-rule" /> Personal workspace
          </p>
          <h1>
            Built After
            <br />
            <em>Class.</em>
          </h1>
          <p className="identity">{profile.identity}</p>
          <button className="launch-link" onClick={launch} data-about-trigger>
            Meet ACX <ArrowUpRight size={16} />
          </button>
        </div>
        <nav className="shortcuts" aria-label="Desktop shortcuts">
          <button onClick={launch} data-about-trigger>
            <span className="tile orange">
              <BookUser />
            </span>
            About.exe
          </button>
          <button onClick={open} aria-haspopup="dialog">
            <span className="tile">
              <FolderOpen />
            </span>
            Applications
          </button>
          <button
            onClick={(event) => launchFrom("github", event.currentTarget)}
            aria-label="GitHub Monitor"
          >
            <span className="tile">
              <Github />
            </span>
            GitHub
          </button>
        </nav>
        <WorkspaceWindows />
      </section>
      <footer className="desktop-base">
        <div className="wallpaper-caption">
          <Map size={15} />
          <span>{wallpapers[wallpaper].name}</span>
        </div>
        <nav className="dock" aria-label="Application dock">
          <button
            onClick={open}
            className="dock-launch"
            data-launcher-trigger
            aria-haspopup="dialog"
            aria-expanded={launcherOpen}
          >
            <Grid2X2 />
            <span>Launcher</span>
          </button>
          <span className="dock-divider" />
          <DockApps />
        </nav>
        <span className="running">
          <Layers2 size={14} />
          {count === 1 ? "1 app open" : count + " apps open"}
        </span>
      </footer>
      <Launcher />
      <Notifications />
    </main>
  );
}
