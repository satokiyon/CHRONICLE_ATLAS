const memoryStore = new Map<string, string>();

export async function loadSetting(key: string): Promise<string | null> {
  try {
    const pf = window.pillowfort?.storage;
    if (pf?.get) {
      const val = await Promise.race([
        Promise.resolve(pf.get<unknown>(key, null)),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 400)),
      ]);
      if (val !== null && val !== undefined) {
        return typeof val === 'string' ? val : JSON.stringify(val);
      }
    } else if (pf?.getItem) {
      const val = await Promise.race([
        Promise.resolve(pf.getItem(key)),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 400)),
      ]);
      if (val !== null && val !== undefined) return String(val);
    }
  } catch {
    // Fallback below
  }
  try {
    const v = window.localStorage.getItem(key);
    if (v !== null) return v;
  } catch {
    // Sandboxed iframe fallback
  }
  return memoryStore.get(key) ?? null;
}

export async function saveSetting(key: string, value: string): Promise<void> {
  memoryStore.set(key, value);
  try {
    const pf = window.pillowfort?.storage;
    if (pf?.set) {
      await Promise.resolve(pf.set(key, value));
      return;
    }
    if (pf?.setItem) {
      await Promise.resolve(pf.setItem(key, value));
      return;
    }
  } catch {
    // Fallback below
  }
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Sandboxed iframe fallback
  }
}
