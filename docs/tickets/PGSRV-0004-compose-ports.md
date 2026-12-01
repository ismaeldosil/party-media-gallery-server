---
type: Ticket Record
title: "PGSRV-0004: Configurable, local-only ports in docker-compose"
description: "docker-compose.yml published Postgres on **** and Redis on **** on every network interface."
tags: [ticket, server]
status: stable
ticket: PGSRV-0004
loop: LOOP-2026-12-01-015417-2f94c3
authors:
  - XYLent main session
date: 2026-11-30
summary: "docker-compose.yml published Postgres on **** and Redis on **** on every network interface. The host ports are now variables (POSTGRES_PORT, REDIS_PORT, PGADMIN_PORT) with the same defaults, and the services are published on 127.0.0.1 only."
---

# PGSRV-0004 — Configurable, local-only ports in docker-compose

Ports are masked as `****` on purpose; the real defaults are in `docker-compose.yml` and `.env.example`.

## Problem

- The host ports were fixed. On a machine that already runs PostgreSQL on **** or Redis on ****
  the containers could not start.
- The ports were published on all interfaces, with the default `postgres` password, so the
  development database was reachable from the local network.

## Change

`docker-compose.yml` publishes each service as `127.0.0.1:${VAR:-default}:container_port`:

| Variable | Default | Service |
|---|---|---|
| `POSTGRES_PORT` | **** | postgres |
| `REDIS_PORT` | **** | redis |
| `PGADMIN_PORT` | **** | pgadmin (`tools` profile) |

Docker Compose reads them from the same `.env` the server uses. `DATABASE_URL` and `REDIS_URL`
must name the same port; `.env.example` says so.

## Verified

With `POSTGRES_PORT=****` and `REDIS_PORT=****` both containers start healthy and listen on
`127.0.0.1` only. Without the variables `docker compose config` resolves the previous ports.
