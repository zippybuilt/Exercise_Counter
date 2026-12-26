# Architecture

Exercise Counter is a static React app. There is no server. The browser is the runtime and `localStorage` is the database.

## Layers

- `src/ui` — presentational React components. No storage access.
- `src/app` — screen state, persistence orchestration, undo notices.
- `src/domain` — exercises, tap entries, timeframe math, totals, validation. Pure TypeScript.
- `src/data` — versioned `localStorage` load/save and schema fallback.
- `src/platform` — clock, IDs, and key-value storage adapters.

UI talks to `src/app`. The app layer loads and saves through `src/data`. Domain functions never import React, the DOM, or storage.

## Data model

```ts
{
  version: 1,
  exercises: [{ id, name, increment, unit }],
  entries: [{ id, exerciseId, amount, loggedAt }]
}
```

`amount` is copied from the exercise increment at tap time, so later increment edits do not rewrite history. `loggedAt` is an ISO timestamp. Totals filter entries with local calendar bounds for the selected timeframe.

## Time

Day, week, month, and year bounds are computed from the device's local timezone. Weeks start on Monday. The UI refreshes "now" on an interval and when the tab becomes visible so overnight rollover stays accurate.
