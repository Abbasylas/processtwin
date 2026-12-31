# ProcessTwin

Draw how work flows, then test staffing, stock and demand before changing anything.

## Set up

You need Node.js 22 or newer, pnpm and Docker Desktop. Run everything from this folder.

1. `pnpm install`
2. Copy `.env.example` to `.env`, then set your own database password (in every place it appears) and `BETTER_AUTH_SECRET`.
3. `pnpm db:up` starts Postgres and a local mail inbox.
4. `pnpm db:migrate` creates the tables.
5. `pnpm dev`, then open http://localhost:3000 and create an account.

Password resets and invitations arrive in the local inbox at http://localhost:8025. No email leaves your computer.

`pnpm db:down` stops the containers and keeps your data.

## Checks

- `pnpm typecheck`
- `pnpm test` runs the unit tests, and the database tests against a separate `processtwin_test` database.
- `pnpm build`, then `pnpm test:e2e` for the browser tests. These use Microsoft Edge.
