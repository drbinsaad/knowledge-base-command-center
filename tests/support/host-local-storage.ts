// A stand-in for the host's device-local storage that really keeps what was
// saved (T37 reads required writes back). Pass a `quota` to model full storage.
export function hostLocalStorage(quota?: number): {
  loadLocalStorage: (key: string) => unknown;
  saveLocalStorage: (key: string, value: unknown) => void;
} {
  const values = new Map<string, string>();
  return {
    loadLocalStorage: (key) => {
      const text = values.get(key);
      return text === undefined ? null : JSON.parse(text) as unknown;
    },
    saveLocalStorage: (key, value) => {
      if (value === null || value === undefined) { values.delete(key); return; }
      const text = JSON.stringify(value);
      if (quota !== undefined && text.length > quota) return;
      values.set(key, text);
    },
  };
}
