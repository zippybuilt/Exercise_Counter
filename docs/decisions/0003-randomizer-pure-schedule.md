# 0003. Randomizer rules stay in pure domain logic

Date: 2026-12-30

## Context

The randomizer queues exercises on a timer, restores unfinished picks after the app was closed, and resets at local midnight. The owner may later add a backend, database, and login.

## Decision

Keep pick selection, interval catch-up, queue changes, undo restoration, and midnight reset in `src/domain/randomizer.ts`. Pass the current time and random source in as arguments. Persist randomizer state in the same versioned document as exercises and history, behind the existing storage boundary.

## Consequences

The UI only displays queues and starts or stops a session. A future server can reuse the same rules with a stored timezone and a durable clock. Schema version 1 data migrates to version 2 without dropping exercises or tap history.
