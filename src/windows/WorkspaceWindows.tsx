import {
  Component,
  Suspense,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from "react";
import { runnableApps, type AppId } from "../registry/apps";
import { useDesktopStore } from "../state/desktopStore";
import { WindowFrame } from "./WindowFrame";
const origins = new Map<AppId, HTMLElement>();
export function launchFrom(id: AppId, origin = document.activeElement) {
  if (origin instanceof HTMLElement) origins.set(id, origin);
  useDesktopStore.getState().launch(id);
}
class AppBoundary extends Component<
  { label: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert" className="p-6">
        {this.props.label} could not load.{" "}
        <button onClick={() => location.reload()}>Reload workspace</button>
      </p>
    ) : (
      this.props.children
    );
  }
}
export function WorkspaceWindows() {
  const layer = useRef<HTMLDivElement>(null);
  const request = useDesktopStore((s) => s.focusRequest);
  useLayoutEffect(() => {
    const el = layer.current!;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width && height)
        useDesktopStore
          .getState()
          .measure({ width, height }, matchMedia("(max-width:760px)").matches);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (!request) return;
    if (request.target) {
      document
        .getElementById(request.target + "-window-title")
        ?.focus({ preventScroll: true });
      return;
    }
    const origin = origins.get(request.source);
    const target =
      origin?.isConnected && origin.checkVisibility()
        ? origin
        : document.querySelector<HTMLElement>("[data-launcher-trigger]");
    target?.focus({ preventScroll: true });
  }, [request]);
  return (
    <div className="window-layer" ref={layer}>
      {runnableApps.map((app) => (
        <WindowFrame key={app.id} app={app}>
          <AppBoundary label={app.label}>
            <Suspense
              fallback={
                <p className="p-6" role="status">
                  Opening {app.label}…
                </p>
              }
            >
              <app.component />
            </Suspense>
          </AppBoundary>
        </WindowFrame>
      ))}
    </div>
  );
}
