export const TIMEFRAMES = ['day', 'week', 'month', 'year'] as const;

export type Timeframe = (typeof TIMEFRAMES)[number];

export type Exercise = {
  id: string;
  name: string;
  increment: number;
  unit: string | null;
};

export type TapEntry = {
  id: string;
  exerciseId: string;
  amount: number;
  loggedAt: string;
};

export type RandomizerState = {
  intervalMs: number;
  running: boolean;
  sessionDate: string | null;
  queuesDate: string | null;
  lastPickAt: string | null;
  nextPickAt: string | null;
  queues: Record<string, number>;
  recentPicks: string[];
  queueReductions: Record<string, string>;
};

export type AppData = {
  version: 2;
  exercises: Exercise[];
  entries: TapEntry[];
  randomizer: RandomizerState;
};

export type AppDataV1 = {
  version: 1;
  exercises: Exercise[];
  entries: TapEntry[];
};

export type ExerciseInput = {
  name: string;
  increment: number;
  unit: string | null;
};

export const STORAGE_SCHEMA_VERSION = 2 as const;
export const LEGACY_STORAGE_SCHEMA_VERSION = 1 as const;
