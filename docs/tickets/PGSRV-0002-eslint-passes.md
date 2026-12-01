---
type: Ticket Record
title: "PGSRV-0002: ESLint passes"
description: "ESLint reported 12 errors on develop, so the CI lint job failed."
tags: [ticket, server]
status: stable
ticket: PGSRV-0002
loop: LOOP-2026-12-01-013834-0020aa
authors:
  - XYLent main session
date: 2026-11-30
summary: "ESLint reported 12 errors on develop, so the CI lint job failed. Fixed without disabling rules: unused imports removed, nullish coalescing where a nullish default was meant, and the bodies of the two party join routes validated with Zod schemas."
---

# PGSRV-0002 — ESLint passes

## What changed

- `src/routes/media/index.ts`, `src/services/storageService.ts`: unused imports removed.
- `src/services/partyService.ts`, `src/services/storageService.ts`: `??` instead of `||` for
  defaults of values that are `null` or `undefined`.
- `src/services/partyService.ts`: new `joinPartySchema` and `joinByAccessCodeSchema`.
- `src/routes/parties/index.ts`: the join routes parse the body with those schemas instead of
  reading untyped fields.
- `.eslintrc.cjs`: `vitest.config.ts` and `coverage` join `ignorePatterns`. `vitest.config.ts` is
  outside the tsconfig the parser uses, so `eslint .` stopped with a parsing error.

## Behaviour change

`POST /api/v1/parties/:id/join` with an `accessCode` that is not a non-empty string now returns a
validation error. Before, the value reached the service. `POST /api/v1/parties/join-by-code`
keeps its 400 "Access code is required".

## Result

`npm run lint` and `npx eslint .`: 0 errors. Two warnings remain in `src/utils/apiResponse.ts`
(`no-unsafe-return`), which the configuration reports as warnings.
