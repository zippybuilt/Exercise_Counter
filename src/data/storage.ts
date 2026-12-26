import { emptyAppData } from '../domain/exercise.ts';
import { parseAppData } from '../domain/schema.ts';
import type { AppData } from '../domain/types.ts';
import type { KeyValueStore } from '../platform/storage-port.ts';

export const STORAGE_KEY = 'exercise-counter';

export function loadAppData(store: KeyValueStore): AppData {
  let raw: string | null;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch {
    return emptyAppData();
  }

  if (raw === null || raw.trim() === '') {
    return emptyAppData();
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return parseAppData(parsed) ?? emptyAppData();
  } catch {
    return emptyAppData();
  }
}

export function saveAppData(store: KeyValueStore, data: AppData): boolean {
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
