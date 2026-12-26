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

export type AppData = {
  version: 1;
  exercises: Exercise[];
  entries: TapEntry[];
};

export type ExerciseInput = {
  name: string;
  increment: number;
  unit: string | null;
};

export const STORAGE_SCHEMA_VERSION = 1 as const;
