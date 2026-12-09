import { createStore } from "zustand/vanilla";
import { defaults, validate, type Preferences } from "./model";
import { preferenceStorage } from "./storage";
import { notify } from "../notifications/store";
interface PreferenceState {
  values: Preferences;
  change: (patch: Partial<Preferences>) => void;
  reset: () => void;
}
export function createPreferences(
  storage: ReturnType<typeof preferenceStorage>,
  announce: (message: string) => void,
) {
  return createStore<PreferenceState>((set, get) => ({
    values: storage.read(),
    change(patch) {
      const values = validate({ ...get().values, ...patch });
      set({ values });
      if (!storage.save(values))
        announce("Preferences apply for this visit. Local saving failed.");
    },
    reset() {
      set({ values: { ...defaults } });
      announce(
        storage.reset()
          ? "Preferences restored to defaults."
          : "Defaults restored for this visit. Local saving failed.",
      );
    },
  }));
}
export const preferences = createPreferences(
  preferenceStorage(() => window.localStorage),
  notify,
);
