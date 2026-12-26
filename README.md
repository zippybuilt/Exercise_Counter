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

## First run

The app starts empty. Add exercises yourself, or tap **Use starter set** if you want a sample list. Starter data is never written unless you choose it.

## Data

Exercises and tap history live under the `exercise-counter` `localStorage` key with schema version `1`. Empty or malformed storage falls back to a clean empty state.
