import { motionAllowed, playMotion } from "./animate";

export function paintedFrame(el: HTMLElement): Keyframe {
  const { opacity, transform } = getComputedStyle(el);
  return { opacity, transform };
}

export interface Departure {
  sample(): Keyframe | undefined;
  stop(): void;
}

// Measure resting layout after sampling and releasing the previous effect.
export function exitSurface(
  source: HTMLElement,
  to: Keyframe,
  stop?: () => void,
): Departure | undefined {
  const from = paintedFrame(source);
  stop?.();
  if (!motionAllowed()) return;
  const rect = source.getBoundingClientRect();
  if (!rect.width) return;
  const shell = document.createElement("div");
  shell.className = source.className + " exit-surface";
  shell.dataset.visible = "true";
  shell.inert = true;
  shell.setAttribute("aria-hidden", "true");
  for (const child of source.children) shell.append(child.cloneNode(true));
  for (const child of shell.querySelectorAll("[id]"))
    child.removeAttribute("id");
  Object.assign(shell.style, {
    position: "fixed",
    inset: "auto",
    left: rect.left + "px",
    top: rect.top + "px",
    width: rect.width + "px",
    height: rect.height + "px",
    maxHeight: "none",
    transformOrigin: getComputedStyle(source).transformOrigin,
    translate: "none",
    margin: "0",
    pointerEvents: "none",
    zIndex: "41",
  });
  document.body.append(shell);
  shell.scrollTop = source.scrollTop;
  const release = playMotion(shell, [from, to], "exit", () => shell.remove());
  return {
    sample: () => (shell.isConnected ? paintedFrame(shell) : undefined),
    stop: release,
  };
}
