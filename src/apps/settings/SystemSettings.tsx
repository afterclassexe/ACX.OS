import { useStore } from "zustand";
import { RotateCcw, Check } from "lucide-react";
import { preferences } from "../../preferences/store";
import {
  wallpapers,
  accents,
  wallpaperURL,
  type Preferences,
} from "../../preferences/model";
import "./settings.css";
export default function SystemSettings() {
  const { values, change, reset } = useStore(preferences);
  return (
    <div className="settings-pane">
      <fieldset>
        <legend>Wallpaper</legend>
        <div className="wallpaper-options">
          {(Object.keys(wallpapers) as Preferences["wallpaper"][]).map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="wallpaper"
                value={id}
                checked={values.wallpaper === id}
                onChange={() => change({ wallpaper: id })}
              />
              <img src={wallpaperURL(id)} alt="" />
              <span>
                {wallpapers[id].name}
                {values.wallpaper === id && <Check size={14} />}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Accent color</legend>
        <div className="accent-options">
          {(Object.keys(accents) as Preferences["accent"][]).map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="accent"
                checked={values.accent === id}
                onChange={() => change({ accent: id })}
              />
              <i style={{ background: accents[id].color }} />
              {accents[id].name}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Motion</legend>
        <div className="motion-options">
          {(["system", "reduce"] as const).map((id) => (
            <label key={id}>
              <input
                type="radio"
                name="motion"
                checked={values.motion === id}
                onChange={() => change({ motion: id })}
              />
              {id === "system" ? "Follow system" : "Reduce motion"}
            </label>
          ))}
        </div>
        <p>Your device’s reduced-motion preference always takes priority.</p>
      </fieldset>
      <button className="settings-reset" onClick={reset}>
        <RotateCcw size={15} />
        Restore defaults
      </button>
    </div>
  );
}
