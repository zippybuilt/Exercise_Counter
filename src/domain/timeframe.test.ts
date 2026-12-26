import { describe, expect, it } from 'vitest';
import {
  getTimeframeBounds,
  isInstantInTimeframe,
  startOfLocalDay,
  startOfLocalWeek,
} from './timeframe.ts';

function localIso(
  year: number,
  monthIndex: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
): string {
  return new Date(
    year,
    monthIndex,
    day,
    hour,
    minute,
    second,
    ms,
  ).toISOString();
}

describe('timeframe boundaries', () => {
  it('uses local midnight for the current day', () => {
    const now = new Date(2026, 11, 26, 15, 30);
    const { startMs, endMs } = getTimeframeBounds('day', now);

    expect(startMs).toBe(new Date(2026, 11, 26).getTime());
    expect(endMs).toBe(new Date(2026, 11, 27).getTime());
    expect(
      isInstantInTimeframe(localIso(2026, 11, 26, 0, 0, 0), 'day', now),
    ).toBe(true);
    expect(
      isInstantInTimeframe(localIso(2026, 11, 25, 23, 59, 59), 'day', now),
    ).toBe(false);
    expect(
      isInstantInTimeframe(localIso(2026, 11, 27, 0, 0, 0), 'day', now),
    ).toBe(false);
  });

  it('rolls the day total over at local midnight', () => {
    const beforeMidnight = new Date(2026, 11, 26, 23, 59, 59);
    const afterMidnight = new Date(2026, 11, 27, 0, 0, 0);
    const lateEntry = localIso(2026, 11, 26, 23, 59, 59);

    expect(isInstantInTimeframe(lateEntry, 'day', beforeMidnight)).toBe(true);
    expect(isInstantInTimeframe(lateEntry, 'day', afterMidnight)).toBe(false);
  });

  it('starts the calendar week on Monday', () => {
    const saturday = new Date(2026, 11, 26, 12);
    expect(startOfLocalWeek(saturday)).toEqual(new Date(2026, 11, 21));

    const monday = new Date(2026, 11, 21, 8);
    expect(startOfLocalWeek(monday)).toEqual(new Date(2026, 11, 21));

    const sunday = new Date(2026, 11, 27, 8);
    expect(startOfLocalWeek(sunday)).toEqual(new Date(2026, 11, 21));
  });

  it('includes Monday through Sunday in the current week and excludes adjacent weeks', () => {
    const now = new Date(2026, 11, 26, 12);
    expect(
      isInstantInTimeframe(localIso(2026, 11, 21, 0, 0, 0), 'week', now),
    ).toBe(true);
    expect(
      isInstantInTimeframe(localIso(2026, 11, 27, 23, 59, 59), 'week', now),
    ).toBe(true);
    expect(
      isInstantInTimeframe(localIso(2026, 11, 20, 23, 59, 59), 'week', now),
    ).toBe(false);
    expect(
      isInstantInTimeframe(localIso(2026, 11, 28, 0, 0, 0), 'week', now),
    ).toBe(false);
  });

  it('rolls the week over on Monday morning', () => {
    const sundayNight = new Date(2026, 11, 27, 23, 0);
    const mondayMorning = new Date(2026, 11, 28, 0, 0);
    const sundayEntry = localIso(2026, 11, 27, 22, 0, 0);

    expect(isInstantInTimeframe(sundayEntry, 'week', sundayNight)).toBe(true);
    expect(isInstantInTimeframe(sundayEntry, 'week', mondayMorning)).toBe(
      false,
    );
  });

  it('uses calendar month boundaries, including year rollover', () => {
    const december = new Date(2026, 11, 26, 9);
    expect(
      isInstantInTimeframe(localIso(2026, 11, 1, 0, 0, 0), 'month', december),
    ).toBe(true);
    expect(
      isInstantInTimeframe(
        localIso(2026, 10, 30, 23, 59, 59),
        'month',
        december,
      ),
    ).toBe(false);
    expect(
      isInstantInTimeframe(localIso(2027, 0, 1, 0, 0, 0), 'month', december),
    ).toBe(false);

    const january = new Date(2027, 0, 1, 0, 0, 0);
    expect(
      isInstantInTimeframe(
        localIso(2026, 11, 31, 23, 59, 59),
        'month',
        january,
      ),
    ).toBe(false);
    expect(
      isInstantInTimeframe(localIso(2027, 0, 1, 0, 0, 0), 'month', january),
    ).toBe(true);
  });

  it('uses calendar year boundaries', () => {
    const now = new Date(2026, 11, 26, 9);
    expect(
      isInstantInTimeframe(localIso(2026, 0, 1, 0, 0, 0), 'year', now),
    ).toBe(true);
    expect(
      isInstantInTimeframe(localIso(2025, 11, 31, 23, 59, 59), 'year', now),
    ).toBe(false);
    expect(
      isInstantInTimeframe(localIso(2027, 0, 1, 0, 0, 0), 'year', now),
    ).toBe(false);
  });

  it('keeps day bounds on local midnights across DST transitions', () => {
    const springForward = new Date(2026, 2, 8, 12);
    const springBounds = getTimeframeBounds('day', springForward);
    expect(springBounds.startMs).toBe(startOfLocalDay(springForward).getTime());
    expect(springBounds.endMs).toBe(new Date(2026, 2, 9).getTime());
    expect(
      isInstantInTimeframe(localIso(2026, 2, 8, 3, 30), 'day', springForward),
    ).toBe(true);

    const fallBack = new Date(2026, 10, 1, 12);
    const fallBounds = getTimeframeBounds('day', fallBack);
    expect(fallBounds.startMs).toBe(new Date(2026, 10, 1).getTime());
    expect(fallBounds.endMs).toBe(new Date(2026, 10, 2).getTime());
  });
});
