import { inArray } from "drizzle-orm";
import { afterAll, afterEach, beforeEach, expect, it, vi } from "vitest";
import { db, pool } from "../db";
import * as tables from "../db/schema";
import { auth } from "../lib/auth";
import { uid } from "../lib/model";

const origin = "http://localhost:3000";
const emails: string[] = [];
const newEmail = () => {
  const email = "google-" + uid() + "@example.com";
  emails.push(email);
  return email;
};

/** A tiny browser: keeps cookies and posts to the auth endpoints. */
function browser() {
  const jar = new Map<string, string>();
  const send = async (path: string, body?: object) => {
    const response = await auth.handler(
      new Request(origin + "/api/auth" + path, {
        method: body ? "POST" : "GET",
        headers: {
          origin,
          "content-type": "application/json",
          cookie: [...jar].map(([key, value]) => key + "=" + value).join("; "),
        },
        body: body && JSON.stringify(body),
      }),
    );
    for (const cookie of response.headers.getSetCookie()) {
      const [, key, value] = cookie.match(/^([^=]+)=([^;]*)/)!;
      if (value) jar.set(key, value);
      else jar.delete(key);
    }
    return response;
  };
  /** Goes to Google and back, as the given Google account. */
  const google = async (path: "/sign-in/social" | "/link-social", profile: object) => {
    const start = await send(path, {
      provider: "google",
      callbackURL: "/projects",
      errorCallbackURL: "/sign-in",
    });
    const { url } = (await start.json()) as { url: string };
    const part = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    vi.stubGlobal("fetch", async () =>
      Response.json({
        access_token: "google-access-token",
        id_token: part({ alg: "none" }) + "." + part(profile) + ".x",
        token_type: "Bearer",
        expires_in: 3600,
      }),
    );
    const state = new URL(url).searchParams.get("state")!;
    const back = await send(
      "/callback/google?code=code&state=" + encodeURIComponent(state),
    );
    return back.headers.get("location");
  };
  const session = async () =>
    (await (await send("/get-session")).json()) as {
      user: { id: string; email: string };
    } | null;
  return { send, google, session, jar };
}
const googleAccount = (email: string) => ({
  sub: "sub-" + email,
  email,
  email_verified: true,
  name: "Gail Google",
});
const password = "a good password";

beforeEach(() => db.delete(tables.rateLimit).then(() => {}));
afterEach(() => vi.unstubAllGlobals());
afterAll(async () => {
  await db.delete(tables.user).where(inArray(tables.user.email, emails));
  await pool.end();
});

it("creates an account from Google without keeping Google's tokens", async () => {
  const email = newEmail();
  const visitor = browser();
  expect(await visitor.google("/sign-in/social", googleAccount(email))).toBe(
    "/projects",
  );
  const { user } = (await visitor.session())!;
  expect(user.email).toBe(email);
  const [stored] = await db
    .select()
    .from(tables.account)
    .where(inArray(tables.account.userId, [user.id]));
  expect(stored).toMatchObject({
    providerId: "google",
    accessToken: null,
    refreshToken: null,
    idToken: null,
  });

  // Adding a password gives the same account a second way in.
  await auth.api.setPassword({
    body: { newPassword: password },
    headers: new Headers({
      cookie: [...visitor.jar].map(([key, value]) => key + "=" + value).join("; "),
    }),
  });
  const other = browser();
  await other.send("/sign-in/email", { email, password });
  expect((await other.session())?.user.id).toBe(user.id);
});

it("connects Google to a password account only after signing in to it", async () => {
  const email = newEmail();
  const owner = browser();
  await owner.send("/sign-up/email", { name: "Pat Password", email, password });
  const { user } = (await owner.session())!;

  // Whoever registered this address may not own it, so Google is refused.
  const visitor = browser();
  expect(
    await visitor.google("/sign-in/social", googleAccount(email)),
  ).toContain("error=account_not_linked");
  expect(await visitor.session()).toBeNull();

  expect(await owner.google("/link-social", googleAccount(newEmail()))).toContain(
    "error=email_does_not_match",
  );
  expect(await owner.google("/link-social", googleAccount(email))).toBe(
    "/projects",
  );
  expect(await visitor.google("/sign-in/social", googleAccount(email))).toBe(
    "/projects",
  );
  expect((await visitor.session())?.user.id).toBe(user.id);
});
