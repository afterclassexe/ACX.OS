import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./theme/desktop.css";
import { Boot } from "./motion/Boot";
import Desktop from "./desktop/Desktop";
import { preferences } from "./preferences/store";
import { applyTheme } from "./preferences/theme";
import "./motion/motion.css";
import { cancelMotion } from "./motion/animate";
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
const syncTheme = () => {
  const previous = document.documentElement.dataset.motion;
  applyTheme(
    document.documentElement,
    preferences.getState().values,
    systemMotion.matches,
  );
  if (
    previous !== "reduce" &&
    document.documentElement.dataset.motion === "reduce"
  ) {
    cancelMotion();
    document.dispatchEvent(new Event("acx-reduce-motion"));
  }
};
syncTheme();
window.addEventListener("resize", cancelMotion);
const unsubscribe = preferences.subscribe(syncTheme);
systemMotion.addEventListener("change", syncTheme);
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    unsubscribe();
    window.removeEventListener("resize", cancelMotion);
    cancelMotion();
    systemMotion.removeEventListener("change", syncTheme);
  });
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Boot />
    <Desktop />
  </StrictMode>,
);
