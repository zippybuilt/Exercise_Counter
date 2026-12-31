import { z } from 'zod';
import { emptyRandomizer, isValidIntervalMs } from './randomizer.ts';
import {
  LEGACY_STORAGE_SCHEMA_VERSION,
  STORAGE_SCHEMA_VERSION,
  type AppData,
  type AppDataV1,
} from './types.ts';

const exerciseSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  increment: z.number().positive().finite(),
  unit: z.string().nullable(),
});

const tapEntrySchema = z.object({
  id: z.string().min(1),
  exerciseId: z.string().min(1),
  amount: z.number().positive().finite(),
  loggedAt: z.string().min(1),
});

const randomizerSchema = z.object({
  intervalMs: z.number().int().refine(isValidIntervalMs),
  running: z.boolean(),
  sessionDate: z.string().nullable(),
  queuesDate: z.string().nullable(),
  lastPickAt: z.string().nullable(),
  nextPickAt: z.string().nullable(),
  queues: z.record(z.string(), z.number().int().nonnegative()),
  recentPicks: z.array(z.string().min(1)),
  queueReductions: z.record(z.string(), z.string().min(1)),
});

export const appDataV1Schema = z.object({
  version: z.literal(LEGACY_STORAGE_SCHEMA_VERSION),
  exercises: z.array(exerciseSchema),
  entries: z.array(tapEntrySchema),
});

export const appDataSchema = z.object({
  version: z.literal(STORAGE_SCHEMA_VERSION),
  exercises: z.array(exerciseSchema),
  entries: z.array(tapEntrySchema),
  randomizer: randomizerSchema,
});

export function migrateAppDataV1(data: AppDataV1): AppData {
  return {
    version: STORAGE_SCHEMA_VERSION,
    exercises: data.exercises,
    entries: data.entries,
    randomizer: emptyRandomizer(),
  };
}

export function parseAppData(value: unknown): AppData | null {
  const current = appDataSchema.safeParse(value);
  if (current.success) {
    return current.data;
  }

  const legacy = appDataV1Schema.safeParse(value);
  if (legacy.success) {
    return migrateAppDataV1(legacy.data);
  }

  return null;
}

export function isLegacyAppData(value: unknown): boolean {
  return appDataV1Schema.safeParse(value).success;
}
