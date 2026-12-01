---
type: Ticket Record
title: "PGSRV-0001: Party, media and unit test suites"
description: "Adds the party, media and unit test suites (303 tests) with their fixtures, sets coverage thresholds in vitest.config.ts and makes CI run the suite with coverage."
tags: [ticket, server]
status: stable
ticket: PGSRV-0001
loop: LOOP-2026-12-01-013834-0020aa
authors:
  - XYLent main session
date: 2026-11-30
summary: "Adds the party, media and unit test suites (303 tests) with their fixtures, sets coverage thresholds in vitest.config.ts and makes CI run the suite with coverage. The tests mock Prisma and Firebase, so they need no database."
---

# PGSRV-0001 — Party, media and unit test suites

## What changed

- `tests/parties.test.ts` and `tests/media.test.ts`: route tests for the party and media endpoints.
- `tests/unit/`: services, middleware, validation schemas and `apiResponse`.
- `tests/fixtures/`: factories shared by the suites.
- `vitest.config.ts`: lcov report, exclusions (types, config, entry point, logger, fixtures) and
  thresholds: lines and statements 70, functions and branches 65.
- `.github/workflows/ci.yml`: the test step runs `npm run test:coverage`, so the thresholds apply
  in CI.
- Test files and `.eslintrc.cjs` formatted with Prettier. `npm run format:check` only covers `src`.

## Result

339 tests passed when the suites were added (36 before). Line coverage 77%.

## Not included

Uploading coverage to Codecov. It sends data to an external service and needs the owner's
decision and a token.

## Known gaps

`storageService.ts` has 38% line coverage and `partyService.ts` 66%.
