export type MotionKind = "feedback" | "exit" | "enter" | "spatial";
const active = new Set<() => void>();
export function motionAllowed() {
  return document.documentElement.dataset.motion !== "reduce";
}
export function cancelMotion() {
  for (const stop of [...active]) stop();
}
export function playMotion(
  el: HTMLElement,
  frames: Keyframe[],
  kind: MotionKind,
  onEnd?: () => void,
): () => void {
  const tokens = getComputedStyle(el);
  const duration = parseFloat(tokens.getPropertyValue("--duration-" + kind));
  if (!motionAllowed() || !el.animate || !(duration > 0)) {
    onEnd?.();
    return () => {};
  }
  const animation = el.animate(frames, {
    duration,
    easing: tokens.getPropertyValue("--ease-smooth-out").trim() || "ease-out",
  });
  function finish() {
    if (!active.delete(finish)) return;
    animation.onfinish = null;
    animation.oncancel = null;
    animation.cancel();
    onEnd?.();
  }
  active.add(finish);
  animation.onfinish = finish;
  animation.oncancel = finish;
  return finish;
}
