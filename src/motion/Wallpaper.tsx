import { useLayoutEffect, useRef } from "react";
import { wallpaperURL, type Preferences } from "../preferences/model";
import { motionAllowed, playMotion } from "./animate";

type Id = Preferences["wallpaper"];
const imageURL = (id: Id) => `url("${wallpaperURL(id)}")`;

// A frozen blend needs at most one paint layer per bundled artwork.
function paintBlend(el: HTMLElement, weights: Map<Id, number>) {
  let sum = 0;
  const layers: HTMLElement[] = [];
  for (const [id, weight] of weights) {
    if (weight <= 0) continue;
    sum += weight;
    const layer = document.createElement("div");
    layer.style.backgroundImage = imageURL(id);
    layer.style.opacity = String(weight / sum);
    layers.push(layer);
  }
  el.replaceChildren(...layers);
}

export function Wallpaper({ id }: { id: Id }) {
  const scene = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLDivElement>(null);
  const base = useRef(id);
  const mix = useRef(new Map<Id, number>());
  const stop = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => {
    const canvas = scene.current!;
    const overlay = trail.current!;
    function settle() {
      stop.current?.();
      base.current = id;
      canvas.style.backgroundImage = imageURL(id);
    }
    let current = true;
    const reduce = () => {
      current = false;
      settle();
    };
    document.addEventListener("acx-reduce-motion", reduce);
    if (!motionAllowed()) settle();
    else if (base.current === id) canvas.style.backgroundImage = imageURL(id);
    else {
      const image = new Image();
      image.src = wallpaperURL(id);
      (image.decode?.() ?? Promise.resolve()).then(
        () => {
          if (!current) return;
          // Sample only when the incoming image is ready. The old blend keeps
          // moving while it decodes, even if several requests are superseded.
          const alpha = overlay.hidden
            ? 0
            : Number(getComputedStyle(overlay).opacity);
          const weights = new Map<Id, number>();
          for (const [key, value] of mix.current)
            weights.set(key, value * alpha);
          weights.set(
            base.current,
            (weights.get(base.current) ?? 0) + 1 - alpha,
          );
          stop.current?.();
          paintBlend(overlay, weights);
          mix.current = weights;
          base.current = id;
          canvas.style.backgroundImage = imageURL(id);
          overlay.hidden = false;
          stop.current = playMotion(
            overlay,
            [{ opacity: 1 }, { opacity: 0 }],
            "spatial",
            () => {
              overlay.hidden = true;
              overlay.replaceChildren();
              mix.current.clear();
            },
          );
        },
        () => {
          /* Keep the last successfully painted artwork. */
        },
      );
    }
    return () => {
      current = false;
      document.removeEventListener("acx-reduce-motion", reduce);
    };
  }, [id]);
  useLayoutEffect(() => () => stop.current?.(), []);
  return (
    <div ref={scene} className="scene" aria-hidden="true">
      <div ref={trail} hidden className="wallpaper-trail" />
    </div>
  );
}
