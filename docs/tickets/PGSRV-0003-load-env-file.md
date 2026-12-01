---
type: Ticket Record
title: "PGSRV-0003: The server loads its .env file"
description: "The server did not read its .env file: dotenv was installed but never loaded, so npm run dev stopped with 'Invalid environment variables'."
tags: [ticket, server]
status: stable
ticket: PGSRV-0003
loop: LOOP-2026-12-01-013834-0020aa
authors:
  - XYLent main session
date: 2026-11-30
summary: "The server did not read its .env file: dotenv was installed but never loaded, so npm run dev stopped with 'Invalid environment variables'. src/config/env.ts now loads .env from the working directory before validating; variables already set in the environment keep priority."
---

# PGSRV-0003 — The server loads its .env file

## Problem

`dotenv` was a dependency that no module imported. `npm run dev` and `npm start` ignored `.env`
and stopped at startup with "Invalid environment variables".

## Change

`src/config/env.ts` calls dotenv's `config()` before it validates `process.env`. dotenv does not
override a variable that is already set, so a deployment that configures the process is not
affected.

`tests/unit/config/env.test.ts` covers both cases: a value read from the file, and a value in the
environment that wins over the file. Both fail without the change.

## Verified

The server was started from an empty folder that held only a `.env` with placeholder values. It
logged "Server running" and `/health/live` answered 200.

## README

`README.md` now describes how to run the server, its variables, scripts and routes.

## Still missing to run against a real database

- The repository has no Prisma migrations. A new database has no tables until the schema is
  applied.
- `npm run db:seed` points to `prisma/seed.ts`, which does not exist.
