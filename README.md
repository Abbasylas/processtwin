# ProcessTwin

Draw how work flows, then test staffing, stock and demand before changing anything.

## Set up

You need Node.js 22 or newer and Docker Desktop. Run everything from this folder.

1. `npm install`
2. Copy `.env.example` to `.env`, then set your own database password (in every place it appears) and `BETTER_AUTH_SECRET`.
3. `npm run db:up` starts Postgres and a local mail inbox.
4. `npm run db:migrate` creates the tables.
5. `npm run dev`, then open http://localhost:3000 and create an account.

Password resets and invitations arrive in the local inbox at http://localhost:8025. No email leaves your computer.

`npm run db:down` stops the containers and keeps your data.

## Checks

- `npm run typecheck`
- `npm test` runs the unit tests, and the database tests against a separate `processtwin_test` database.
- `npm run build`, then `npm run test:e2e` for the browser tests. These use Microsoft Edge.
