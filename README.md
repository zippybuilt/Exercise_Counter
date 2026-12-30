# Exercise Counter

A single-device personal exercise counter. Tap a large button to log a set, switch Day / Week / Month / Year totals, and keep everything in this browser with `localStorage`. No backend or login.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## Scripts

| Script              | Purpose                                           |
| ------------------- | ------------------------------------------------- |
| `npm run dev`       | Start the Vite dev server                         |
| `npm run build`     | Typecheck and build the static app                |
| `npm run preview`   | Preview the production build                      |
| `npm run lint`      | ESLint, Prettier check, and import-boundary check |
| `npm run typecheck` | Strict TypeScript across app, config, and tests   |
| `npm test`          | Unit and UI tests (Vitest)                        |
| `npm run test:e2e`  | Playwright end-to-end tests                       |

## How totals work

Each tap stores a timestamped entry with the increment that was configured at that moment. Totals are recalculated from those entries using local calendar boundaries:

- **Day:** local midnight today through the next midnight
- **Week:** Monday 00:00 through the next Monday (ISO calendar week)
- **Month:** first of the current month
- **Year:** January 1 of the current year

Changing an exercise increment affects future taps only.

## Randomizer

The randomizer queues exercises from the current list. Open **Setup** to choose an interval from 1 minute to 24 hours, then press **Go**. The first pick happens immediately; later picks follow that interval. Saving a different interval while the randomizer is running applies any picks already due, then starts the next pick one full new interval after the save. Saving the same interval again does not move the schedule. Each pick adds 1 to that exercise's queue. Logging the exercise reduces the queue by 1, never below 0. Unfinished picks accumulate. The same exercise is not picked more than three times in a row unless it is the only exercise.

**Stop** keeps the current queues. At local midnight every queue resets to 0 and the randomizer stays stopped until **Go** is pressed again. A pick that would land exactly on midnight does not happen. Logged totals are unchanged by the midnight reset.

If the app was closed, due picks are filled in on the original schedule when it opens again. If midnight passed in the meantime, queues are cleared and the randomizer stays stopped.

## First run

The app starts empty. Add exercises yourself, or tap **Use starter set** if you want a sample list. Starter data is never written unless you choose it. Pressing **Go** with an empty list loads the starter set and makes the first pick.

## Data

Exercises, tap history, and randomizer state live under the `exercise-counter` `localStorage` key with schema version `2`. Schema version `1` data is migrated on load so existing exercises and history are kept. Empty or malformed storage falls back to a clean empty state.
