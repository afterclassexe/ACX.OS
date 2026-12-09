import { create } from "zustand";
import { runnableApps, type AppId } from "../registry/apps";
import {
  activeId,
  emptySession,
  transition,
  type WindowSession,
} from "../windows/engine";
import type { Rect, Size } from "../windows/geometry";
interface DesktopState {
  session: WindowSession<AppId>;
  bounds: Size;
  compact: boolean;
  launcherOpen: boolean;
  focusRequest: { target: AppId | null; source: AppId } | null;
  launch: (id: AppId) => void;
  focus: (id: AppId) => void;
  dismiss: (id: AppId, action: "close" | "minimize") => void;
  toggleMaximize: (id: AppId) => void;
  commit: (id: AppId, rect: Rect) => void;
  measure: (bounds: Size, compact: boolean) => void;
  openLauncher: () => void;
  closeLauncher: () => void;
}
export const useDesktopStore = create<DesktopState>((set) => ({
  session: emptySession<AppId>(),
  bounds: { width: 1024, height: 640 },
  compact: false,
  launcherOpen: false,
  focusRequest: null,
  launch: (id) => {
    const app = runnableApps.find((item) => item.id === id);
    if (!app) return;
    set((s) => ({
      session: transition(s.session, {
        type: "launch",
        id,
        defaultSize: app.defaultSize,
        minSize: app.minSize,
        bounds: s.bounds,
      }),
      launcherOpen: false,
      focusRequest: { target: id, source: id },
    }));
  },
  focus: (id) =>
    set((s) => {
      const session = transition(s.session, { type: "focus", id });
      return session === s.session ? s : { session };
    }),
  dismiss: (id, type) =>
    set((s) => {
      const session = transition(s.session, { type, id });
      return session === s.session
        ? s
        : { session, focusRequest: { target: activeId(session), source: id } };
    }),
  toggleMaximize: (id) =>
    set((s) => ({
      session: transition(s.session, {
        type: "toggleMaximize",
        id,
        bounds: s.bounds,
      }),
    })),
  commit: (id, rect) =>
    set((s) =>
      s.compact
        ? s
        : {
            session: transition(s.session, {
              type: "geometry",
              id,
              rect,
              bounds: s.bounds,
            }),
          },
    ),
  measure: (bounds, compact) =>
    set((s) => {
      if (compact) return s.compact ? s : { compact: true };
      if (
        !s.compact &&
        bounds.width === s.bounds.width &&
        bounds.height === s.bounds.height
      )
        return s;
      return {
        compact: false,
        bounds,
        session: transition(s.session, { type: "reflow", bounds }),
      };
    }),
  openLauncher: () => set({ launcherOpen: true }),
  closeLauncher: () => set({ launcherOpen: false }),
}));
