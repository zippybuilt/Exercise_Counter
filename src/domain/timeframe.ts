import type { Timeframe } from './types.ts';

/** ISO calendar weeks start on Monday. */
export const WEEK_STARTS_ON_MONDAY = 1;

export type TimeframeBounds = {
  startMs: number;
  endMs: number;
};

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function startOfLocalWeek(date: Date): Date {
  const start = startOfLocalDay(date);
  const weekday = start.getDay();
  const daysFromMonday = (weekday + 6) % 7;
  start.setDate(start.getDate() - daysFromMonday);
  return start;
}

export function startOfLocalMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function startOfLocalYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1);
}

export function getTimeframeBounds(
  timeframe: Timeframe,
  now: Date,
): TimeframeBounds {
  const start = startForTimeframe(timeframe, now);
  const end = endForTimeframe(timeframe, start);
  return { startMs: start.getTime(), endMs: end.getTime() };
}

export function isInstantInTimeframe(
  loggedAt: string,
  timeframe: Timeframe,
  now: Date,
): boolean {
  const instantMs = Date.parse(loggedAt);
  if (Number.isNaN(instantMs)) {
    return false;
  }
  const { startMs, endMs } = getTimeframeBounds(timeframe, now);
  return instantMs >= startMs && instantMs < endMs;
}

function startForTimeframe(timeframe: Timeframe, now: Date): Date {
  switch (timeframe) {
    case 'day':
      return startOfLocalDay(now);
    case 'week':
      return startOfLocalWeek(now);
    case 'month':
      return startOfLocalMonth(now);
    case 'year':
      return startOfLocalYear(now);
  }
}

function endForTimeframe(timeframe: Timeframe, start: Date): Date {
  switch (timeframe) {
    case 'day':
      return new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + 1,
      );
    case 'week':
      return new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + 7,
      );
    case 'month':
      return new Date(start.getFullYear(), start.getMonth() + 1, 1);
    case 'year':
      return new Date(start.getFullYear() + 1, 0, 1);
  }
}
