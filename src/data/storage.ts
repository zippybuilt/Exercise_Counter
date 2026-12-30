import { emptyAppData } from '../domain/exercise.ts';
import { isLegacyAppData, parseAppData } from '../domain/schema.ts';
import type { AppData } from '../domain/types.ts';
import type { KeyValueStore } from '../platform/storage-port.ts';

export const STORAGE_KEY = 'exercise-counter';

export type LoadedAppData = {
  data: AppData;
  raw: string | null;
  valid: boolean;
  migratedFromV1: boolean;
};

export function loadAppData(store: KeyValueStore): AppData {
  return readAppData(store).data;
}

export function readAppData(store: KeyValueStore): LoadedAppData {
  let raw: string | null;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch {
    return {
      data: emptyAppData(),
      raw: null,
      valid: false,
      migratedFromV1: false,
    };
  }

  if (raw === null || raw.trim() === '') {
    return { data: emptyAppData(), raw, valid: false, migratedFromV1: false };
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    const data = parseAppData(parsed);
    if (!data) {
      return { data: emptyAppData(), raw, valid: false, migratedFromV1: false };
    }
    return {
      data,
      raw,
      valid: true,
      migratedFromV1: isLegacyAppData(parsed),
    };
  } catch {
    return { data: emptyAppData(), raw, valid: false, migratedFromV1: false };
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
