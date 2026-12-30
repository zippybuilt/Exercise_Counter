# Architecture

Exercise Counter is a static React app. There is no server. The browser is the runtime and `localStorage` is the database.

## Layers

- `src/ui` — presentational React components. No storage access.
- `src/app` — screen state, persistence orchestration, undo notices, and randomizer timers.
- `src/domain` — exercises, tap entries, timeframe math, totals, validation, and randomizer rules. Pure TypeScript.
- `src/data` — versioned `localStorage` load/save, schema v1 migration, and schema fallback.
- `src/platform` — clock, IDs, and key-value storage adapters.

UI talks to `src/app`. The app layer loads and saves through `src/data`. Domain functions never import React, the DOM, or storage. Randomizer scheduling, pick selection, queue updates, and midnight reset are pure functions of saved state, the current time, and an injected random source, so the same rules can later run on a server.

## Data model

```ts
{
  version: 2,
  exercises: [{ id, name, increment, unit }],
  entries: [{ id, exerciseId, amount, loggedAt }],
  randomizer: {
    intervalMs,
    running,
    sessionDate,
    queuesDate,
    lastPickAt,
    nextPickAt,
    queues: { [exerciseId]: count },
    recentPicks: [exerciseId],
    queueReductions: { [entryId]: exerciseId }
  }
}
```

`amount` is copied from the exercise increment at tap time, so later increment edits do not rewrite history. `loggedAt` is an ISO timestamp. Totals filter entries with local calendar bounds for the selected timeframe.

Schema version `1` documents contain only `exercises` and `entries`. Load migrates them to version `2` with an idle randomizer and empty queues.

## Time

Day, week, month, and year bounds are computed from the device's local timezone. Weeks start on Monday. Randomizer picks also use local time: the next pick is `intervalMs` after the previous pick, and a pick that would fall on or after the next local midnight is skipped. Saving a different interval while the randomizer is running first applies picks already due under the old interval, then schedules the next pick one full new interval after the save. Saving the same interval again leaves the schedule unchanged. The UI refreshes "now" on an interval, when a pick or midnight is due, and when the tab becomes visible so overnight rollover stays accurate.

## Later backend

A hosted version can keep this domain layer, replace `src/data` with an API-backed store, and key saved documents by signed-in user. Midnight and catch-up still need the user's timezone. No backend, login, or notifications are part of the current app.
