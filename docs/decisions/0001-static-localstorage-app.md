# 0001. Static localStorage app

Date: 2026-12-26

## Context

This project is a personal, single-device exercise counter. The requested product has no accounts, sync, or server.

## Decision

Ship a static React + Vite frontend. Persist a versioned JSON document in `localStorage`. Validate stored data with zod and fall back to an empty state if it is missing or malformed.

## Consequences

The app works offline after load and needs no hosting beyond static files. Data stays on one browser profile. Clearing site data clears history.
