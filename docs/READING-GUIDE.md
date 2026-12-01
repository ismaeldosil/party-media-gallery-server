---
type: Guide
title: "Reading guide"
description: "Where to start in this bundle, by goal."
tags: [docs, onboarding]
status: draft
---
# Reading guide

## TL;DR

- **Running the server?** Start with the [README](../README.md): setup, variables, scripts and routes.
- **Why something changed?** Each ticket has a record in [tickets](tickets/).
- **Writing a document?** Read [How we write documentation here](WRITING-STYLE.md) first.

---

## Reading paths

| Goal | Read | Time |
|---|---|---|
| Run the server locally | [README](../README.md), sections "Run it locally" and "Local database" | 5 min |
| Understand the local database setup | [PGSRV-0004](tickets/PGSRV-0004-compose-ports.md), [PGSRV-0005](tickets/PGSRV-0005-initial-migration.md) | 5 min |
| Know what the tests cover | [PGSRV-0001](tickets/PGSRV-0001-test-suite.md) | 3 min |
| Plan work on the app side | The app's [server integration plan](https://github.com/ismaeldosil/party-media-gallery-app/blob/develop/docs/plans/PGAPP-0005-server-integration-plan.md) | 10 min |

## What it means for you

- The README and the code in `src/` are the source of truth for routes and variables.
- New ticket? Add its record to `tickets/` and a line to [log.md](log.md).
- Run `uv run scripts/okf-bundle.py index` and then `check` before committing.
