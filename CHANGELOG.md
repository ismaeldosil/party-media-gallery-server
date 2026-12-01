# Changelog

## [Unreleased]

### Added

- test: party, media and unit test suites with fixtures; coverage thresholds; CI runs the suite
  with coverage (PGSRV-0001)
- feat: initial Prisma migration with the 16 tables of the schema (PGSRV-0005)
- docs: README with run steps, environment variables, scripts and routes (PGSRV-0003)

### Changed

- chore: docker-compose host ports are configurable (`POSTGRES_PORT`, `REDIS_PORT`,
  `PGADMIN_PORT`) and published on 127.0.0.1 only (PGSRV-0004)
- fix: the party join routes validate their body with Zod schemas (PGSRV-0002)

### Fixed

- fix: ESLint passes, on `src` and on the whole repository (PGSRV-0002)
- fix: the server loads `.env` at startup (PGSRV-0003)
