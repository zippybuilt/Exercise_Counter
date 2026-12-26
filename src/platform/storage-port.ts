export type KeyValueStore = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

export function createMemoryStorage(
  initial: Record<string, string> = {},
): KeyValueStore {
  const data = { ...initial };
  return {
    getItem(key) {
      return data[key] ?? null;
    },
    setItem(key, value) {
      data[key] = value;
    },
  };
}

export function getBrowserStorage(): {
  store: KeyValueStore;
  isPersistent: boolean;
} {
  try {
    const probeKey = '__exercise_counter_probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return { store: window.localStorage, isPersistent: true };
  } catch {
    return { store: createMemoryStorage(), isPersistent: false };
  }
}
