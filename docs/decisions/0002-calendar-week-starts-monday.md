# 0002. Calendar week starts on Monday

Date: 2026-12-26

## Context

Week totals must use local calendar boundaries so rollover is predictable.

## Decision

Treat the calendar week as Monday 00:00 local time through the next Monday, matching ISO weeks.

## Consequences

Sunday belongs to the week that started the previous Monday. Tests pin `TZ=America/New_York` so boundary cases stay deterministic.
