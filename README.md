# Party Gallery Server

Backend API for Party Gallery, the social party sharing app. The client is
[party-media-gallery-app](https://github.com/Ismael-Playground/party-media-gallery-app)
(Kotlin Multiplatform).

Node.js 20+, TypeScript, Express, Prisma on PostgreSQL, Firebase Admin (auth and storage),
Zod for validation, Vitest for tests.

## Run it locally

```bash
npm install
cp .env.example .env        # then fill in the values, see the table below
npm run db:generate         # generates the Prisma client
npm run dev                 # http://localhost:3000, reloads on change
```

The server reads `.env` from the directory it is started in. A variable that is already set in
the environment wins over the file.

`docker-compose.yml` starts PostgreSQL 15, Redis 7 and pgAdmin for local development.

### Database schema

The repository has no Prisma migrations yet, only `prisma/schema.prisma`. A new database has no
tables until the schema is applied to it. For a local development database:

```bash
npm run db:push
```

`npm run db:seed` points to `prisma/seed.ts`, which does not exist yet.

### Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `NODE_ENV` | no | `development` | `development`, `test` or `production` |
| `PORT` | no | `3000` | |
| `CORS_ORIGIN` | no | `*` | |
| `DATABASE_URL` | yes | | PostgreSQL connection URL |
| `REDIS_URL` | no | | Used by the health check when set |
| `JWT_SECRET` | yes | | At least 32 characters |
| `JWT_EXPIRES_IN` | no | `7d` | |
| `FIREBASE_PROJECT_ID` | yes | | |
| `FIREBASE_PRIVATE_KEY` | yes | | |
| `FIREBASE_CLIENT_EMAIL` | yes | | Service account email |
| `ALGOLIA_APP_ID`, `ALGOLIA_API_KEY` | no | | |

The schema that validates them is `src/config/env.ts`. The server stops at startup and names the
invalid variables when one is missing or malformed.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with reload |
| `npm run build`, `npm start` | Compile to `dist/` and run the compiled server |
| `npm test` | Run the tests once |
| `npm run test:coverage` | Run the tests with coverage; fails under the thresholds in `vitest.config.ts` |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | The checks CI runs |
| `npm run db:generate`, `db:push`, `db:migrate`, `db:studio` | Prisma |

The tests mock the database and Firebase, so they need neither.

## API

All routes except health are under `/api/v1`. The route files in `src/routes/` are the source of
truth for paths and request bodies.

| Area | Routes file | Covers |
|---|---|---|
| Health | `src/routes/health.ts` | `/health`, `/health/ready`, `/health/live` |
| Auth | `src/routes/auth/index.ts` | register, login, current user |
| Users | `src/routes/users/index.ts` | profile, username check, a user's parties and media |
| Parties | `src/routes/parties/index.ts` | CRUD, join (by id or access code), leave, attendees, party media |
| Media | `src/routes/media/index.ts` | upload URL, confirm upload, like, favorite, delete |

Responses use one envelope, built in `src/utils/apiResponse.ts`: `success`, then `data` or an
error `message`, plus pagination data on list endpoints.
