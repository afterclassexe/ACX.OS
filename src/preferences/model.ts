export const wallpapers = {
  ridge: { name: "Copper Ridge", file: "copper-ridge.webp" },
  tide: { name: "Tidal Atlas", file: "tidal-atlas.webp" },
  orbit: { name: "Lunar Trace", file: "lunar-trace.webp" },
} as const;
export const accents = {
  orange: {
    name: "ACX Orange",
    color: "#e85a24",
    hover: "#ff6a2b",
    focus: "#ffc194",
  },
  blue: {
    name: "Glacier Blue",
    color: "#83a7ff",
    hover: "#a6c2ff",
    focus: "#d3e1ff",
  },
  jade: {
    name: "Sea Glass",
    color: "#70c9ad",
    hover: "#91e0c6",
    focus: "#b8f4e1",
  },
} as const;
export interface Preferences {
  wallpaper: keyof typeof wallpapers;
  accent: keyof typeof accents;
  motion: "system" | "reduce";
}
export const defaults: Preferences = {
  wallpaper: "ridge",
  accent: "orange",
  motion: "system",
};
export function validate(value: unknown): Preferences {
  if (!value || typeof value !== "object") return { ...defaults };
  const input = value as Partial<Preferences>;
  return {
    wallpaper:
      typeof input.wallpaper === "string" &&
      Object.hasOwn(wallpapers, input.wallpaper)
        ? input.wallpaper
        : defaults.wallpaper,
    accent:
      typeof input.accent === "string" && Object.hasOwn(accents, input.accent)
        ? input.accent
        : defaults.accent,
    motion: input.motion === "reduce" ? "reduce" : "system",
  };
}
export function reducedMotion(choice: Preferences["motion"], system: boolean) {
  return choice === "reduce" || system;
}
export function wallpaperURL(id: Preferences["wallpaper"]) {
  return import.meta.env.BASE_URL + "wallpapers/" + wallpapers[id].file;
}
