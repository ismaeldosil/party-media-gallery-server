---
type: Ticket Record
title: "PGSRV-0006: Security updates inside the declared ranges"
description: "npm audit reported 51 advisories."
tags: [ticket, server]
status: stable
ticket: PGSRV-0006
loop: LOOP-2026-12-01-015939-91caa1
authors:
  - XYLent main session
date: 2026-11-30
summary: "npm audit reported 51 advisories. The updates that stay inside the version ranges of package.json were applied (package-lock.json only): 14 advisories remain and production dependencies have no critical one. The rest need a major version of zod, firebase-admin, uuid or vitest, one ticket each."
---

# PGSRV-0006 — Security updates inside the declared ranges

## Change

`npm audit fix`, without `--force`. Only `package-lock.json` changes; `package.json` and the
source are untouched. Among the direct dependencies it moves express to 4.22.3, compression to
1.8.2 and morgan to 1.12.1.

| | Before | After |
|---|---|---|
| All dependencies | 51 (7 critical, 26 high) | 14 (3 critical, 2 high) |
| Production only | 29 (4 critical, 11 high) | 8 (0 critical, 1 high) |

## Verified

Lint, typecheck, format check and build pass. 341 tests pass. The compiled server boots against
the local database: `/health` reports database and redis connected and
`GET /api/v1/parties` answers 200.

## What remains

Every remaining advisory is fixed only by a major version. Each is its own ticket, because the
new major can change behaviour.

| Library | Severity | Scope | Needs |
|---|---|---|---|
| `zod` | high | production | 4.x |
| `firebase-admin` (and its Google Cloud dependencies) | moderate | production | 14.x |
| `uuid` | moderate | production | 14.x |
| `vitest`, `@vitest/coverage-v8` (and vite, esbuild) | critical | development only | 5.x |
