import { z } from 'zod';
import { STORAGE_SCHEMA_VERSION, type AppData } from './types.ts';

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

export const appDataSchema = z.object({
  version: z.literal(STORAGE_SCHEMA_VERSION),
  exercises: z.array(exerciseSchema),
  entries: z.array(tapEntrySchema),
});

export function parseAppData(value: unknown): AppData | null {
  const parsed = appDataSchema.safeParse(value);
  if (!parsed.success) {
    return null;
  }
  return parsed.data;
}
