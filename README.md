# ProcessTwin

Draw how work flows, then test staffing, stock and demand before changing anything.

## Set up

You need Node.js 22 or newer, pnpm and Docker Desktop. Run everything from this folder.

1. `pnpm install`
2. Copy `.env.example` to `.env`, then set your own database password (in every place it appears) and `BETTER_AUTH_SECRET`.
3. `pnpm db:up` starts Postgres and a local mail inbox.
4. `pnpm db:migrate` creates the tables.
5. `pnpm dev`, then open http://localhost:3000 and create an account.

Creating an account sends a link to confirm the email address. The account is created only after that link is opened. Until you set up real email below, every message arrives in the local inbox at http://localhost:8025 and nothing leaves your computer.

`pnpm db:down` stops the containers and keeps your data.

## Send real email (Gmail)

With the local inbox, anyone at this computer can open the link for any address. To check that addresses are real, send through Gmail:

1. Turn on [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification) for the Google account that will send the messages.
2. Create an [app password](https://myaccount.google.com/apppasswords). It is separate from your normal password and from the Google sign-in keys.
3. Add these to `.env.local`, then restart the app:

   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_USER=you@gmail.com
   SMTP_PASSWORD=your-app-password
   MAIL_FROM="ProcessTwin <you@gmail.com>"
   ```

Tests always use the local inbox.

## Sign in with Google (optional)

You need an OAuth client ID and secret, not an API key.

1. In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create or choose a project and fill in the consent screen. Choose **External**, and add the Google accounts you will test with as test users.
2. Create an OAuth client of type **Web application**.
3. Under **Authorized redirect URIs**, add `http://localhost:3000/api/auth/callback/google` exactly.
4. Put both values in `.env.local`, then restart the app:

   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```

One account can use both ways in. Google connects by itself to the account with the same email, and Google accounts need no confirmation email. Someone who joined with Google can set a password in Settings.

## Five-minute demo

Create a new account first, so the examples are untouched. Keep the mail inbox open in a second tab.

1. **Projects.** Open **Support surge**: one specialist handles simple and complex requests.
2. **Process.** Select "Resolve simple request" on the map to show its time and who does it. Edits save by themselves.
3. **Run simulation.** Keep the default values and run. With one specialist, 87 requests finish and 70 are still waiting. Drag the slider to watch the queue build.
4. **Scenarios.** The answer is at the top: a second specialist finishes 72 more and cuts the average wait from 117.9 to 2.5 minutes, for $240.00 more a shift. Change "Two specialists" to 3 and press **Compare options** to test a third.
5. **Process, Staff & costs.** Enter what each finished request earns, add rent or employer costs, and compare again. The recommendation now includes what is left after costs.
6. **Clinic registration, Reports.** An extra receptionist adds $176.00 a shift and changes nothing, but a second reviewer doubles the output. Print the report or save it as a PDF.
7. **Team.** Invite someone as a Viewer, open the invitation from the inbox in a private window, and show that they can look but not change anything.

The same random seed always gives the same figures.

## If you host it

The app is set up for one computer. Before putting it online:

- Serve it over HTTPS and set `BETTER_AUTH_URL` to that address. Sign-in cookies then become HTTPS-only.
- Put it behind a proxy that overwrites `X-Forwarded-For`. Sign-in limits are counted per address, and a visitor could otherwise fake theirs.
- Point the `SMTP_` settings at a real mail service. Without one, new people cannot confirm their email.
- Add the new address to the Google client, as `https://your-address/api/auth/callback/google`.

## Checks

- `pnpm typecheck`
- `pnpm test` runs the unit tests, and the database tests against a separate `processtwin_test` database.
- `pnpm build`, then `pnpm test:e2e` for the browser tests. These use Microsoft Edge.
