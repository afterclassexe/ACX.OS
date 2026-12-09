import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { profile } from "../content/profile";
import { BrandMark } from "../desktop/BrandMark";
import { motionAllowed } from "./animate";

const key = "acx.os.boot-seen";
let visited = false;

function firstVisit() {
  if (!motionAllowed() || visited) return false;
  try {
    if (sessionStorage.getItem(key) !== "1") return true;
    // A newly opened tab can inherit its opener's sessionStorage, but has
    // its own initial history entry. Reloads keep that entry's marker.
    return !!window.opener && history.length === 1 && !history.state?.[key];
  } catch {
    return true;
  }
}

export function Boot() {
  const [shown, setShown] = useState(firstVisit);
  const panel = useRef<HTMLDialogElement>(null);

  function dismiss(returnFocus: boolean) {
    if (!panel.current?.open) return;
    panel.current.close();
    setShown(false);
    if (returnFocus)
      document
        .querySelector<HTMLElement>("[data-launcher-trigger]")
        ?.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    visited = true;
    try {
      sessionStorage.setItem(key, "1");
      if (window.opener && !history.state?.[key])
        history.replaceState({ ...history.state, [key]: true }, "");
    } catch {
      /* The in-memory flag still covers remounts when storage is unavailable. */
    }
    const el = panel.current;
    if (!shown || !el) return;
    el.showModal();
    const reduce = () => dismiss(false);
    document.addEventListener("acx-reduce-motion", reduce);
    // Also release the modal if a user stylesheet disables animation events.
    const fallback = window.setTimeout(() => dismiss(false), 1950);
    return () => {
      clearTimeout(fallback);
      document.removeEventListener("acx-reduce-motion", reduce);
      if (el.open) el.close();
    };
  }, [shown]);

  return shown ? (
    <dialog
      ref={panel}
      className="boot-signature"
      aria-label="ACX.OS startup"
      onCancel={(event) => {
        event.preventDefault();
        dismiss(true);
      }}
      onAnimationEnd={(event) => {
        if (
          event.currentTarget === event.target &&
          event.animationName === "boot-depart"
        )
          dismiss(false);
      }}
    >
      <div className="boot-center">
        <div className="boot-identity">
          <BrandMark />
          <strong>
            {profile.name}
            <span>.OS</span>
          </strong>
        </div>
        <p className="boot-tagline">{profile.tagline}</p>
        <div className="boot-sequence">
          <div className="boot-track" aria-hidden="true">
            <i />
          </div>
          <span>Initializing workspace</span>
        </div>
      </div>
      <button className="boot-skip" onClick={() => dismiss(true)}>
        Skip startup <ArrowRight aria-hidden="true" size={14} />
      </button>
    </dialog>
  ) : null;
}
