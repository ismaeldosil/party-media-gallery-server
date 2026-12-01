# One record per ticket: what changed and how it was checked

* [PGSRV-0001: Party, media and unit test suites](PGSRV-0001-test-suite.md) - Adds the party, media and unit test suites (303 tests) with their fixtures, sets coverage thresholds in vitest.config.ts and makes CI run the suite with coverage.
* [PGSRV-0002: ESLint passes](PGSRV-0002-eslint-passes.md) - ESLint reported 12 errors on develop, so the CI lint job failed.
* [PGSRV-0003: The server loads its .env file](PGSRV-0003-load-env-file.md) - The server did not read its .env file: dotenv was installed but never loaded, so npm run dev stopped with 'Invalid environment variables'.
* [PGSRV-0004: Configurable, local-only ports in docker-compose](PGSRV-0004-compose-ports.md) - docker-compose.yml published Postgres on **** and Redis on **** on every network interface.
* [PGSRV-0005: Initial Prisma migration](PGSRV-0005-initial-migration.md) - The repository had a Prisma schema but no migrations, so a new database had no tables and the CI step 'prisma migrate deploy' applied nothing.
* [PGSRV-0006: Security updates inside the declared ranges](PGSRV-0006-security-updates.md) - npm audit reported 51 advisories.
