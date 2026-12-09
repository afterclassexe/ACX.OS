import { defaults, validate, type Preferences } from "./model";
export const preferenceKey = "acx.os.preferences";
type StoragePort = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export function preferenceStorage(access: () => StoragePort) {
  return {
    read(): Preferences {
      try {
        const raw = access().getItem(preferenceKey);
        if (raw) {
          const record = JSON.parse(raw);
          if (record?.version === 1) return validate(record.values);
        }
      } catch {
        /* Browser storage is optional. */
      }
      return { ...defaults };
    },
    save(values: Preferences) {
      try {
        access().setItem(preferenceKey, JSON.stringify({ version: 1, values }));
        return true;
      } catch {
        return false;
      }
    },
    reset() {
      try {
        access().removeItem(preferenceKey);
        return true;
      } catch {
        return false;
      }
    },
  };
}
