import {
  accents,
  wallpaperURL,
  reducedMotion,
  type Preferences,
} from "./model";
export function applyTheme(
  root: HTMLElement,
  values: Preferences,
  systemReduced: boolean,
) {
  const palette = accents[values.accent];
  root.dataset.accent = values.accent;
  root.dataset.wallpaper = values.wallpaper;
  root.dataset.motion = reducedMotion(values.motion, systemReduced)
    ? "reduce"
    : "system";
  root.style.setProperty("--accent", palette.color);
  root.style.setProperty("--hover", palette.hover);
  root.style.setProperty("--focus", palette.focus);
  root.style.setProperty(
    "--wallpaper-image",
    `url("${wallpaperURL(values.wallpaper)}")`,
  );
}
