import { expect, test } from "@playwright/test";
import {
  fillSignUp,
  linkFromEmail,
  newEmail,
  openDetails,
  openSupport,
  password,
  signUp,
} from "./helpers";

test("signed-out visitors and other workspaces are kept out", async ({
  page,
  browser,
}) => {
  await page.goto("/projects");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("wrong password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").first()).toContainText(/invalid/i);

  await signUp(page, newEmail("first"));
  await openSupport(page);
  const renamed = await page.request.post("/api/auth/update-user", {
    headers: { origin: "http://localhost:3100" },
    data: { name: "x".repeat(81) },
  });
  expect(renamed.status()).toBe(400);
  const stranger = await (await browser.newContext()).newPage();
  await signUp(stranger, newEmail("second"));
  await stranger.goto(page.url());
  await expect(stranger.getByText(/can’t find that page/)).toBeVisible();
});

test("Google is offered, and a clash explains how to connect it", async ({
  page,
}) => {
  await page.goto("/sign-up");
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  // Stop at the door: the tests never contact Google.
  await page.route("https://accounts.google.com/**", (route) =>
    route.fulfill({ body: "Google" }),
  );
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await page.waitForURL(/accounts\.google\.com/);
  const address = new URL(page.url()).searchParams;
  expect(address.get("client_id")).toBe("test-client");
  expect(address.get("redirect_uri")).toBe(
    "http://localhost:3100/api/auth/callback/google",
  );

  const email = newEmail("google");
  await signUp(page, email);
  await page.goto("/settings");
  await expect(
    page.getByRole("button", { name: "Connect Google" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/sign-in/);
  await page.goto("/sign-in?error=account_not_linked");
  await expect(page.getByText(/already has a password here/)).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page
    .getByRole("button", { name: "Sign in and connect Google" })
    .click();
  await page.waitForURL(/accounts\.google\.com/);
});

test("a forgotten password can be replaced by email", async ({ page }) => {
  const email = newEmail("reset");
  await signUp(page, email);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(
    page.getByRole("heading", { name: "Reset your password" }),
  ).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.goto(await linkFromEmail(email, /http\S*reset-password\S*/));
  await page.getByLabel(/^New password/).fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  const signIn = async (value: string) => {
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(value);
    await page.getByRole("button", { name: "Sign in" }).click();
  };
  await signIn(password);
  await expect(page.getByRole("alert").first()).toContainText(/invalid/i);
  await signIn("a brand new password");
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
});

test("an invited viewer can look but not change", async ({ page, browser }) => {
  await signUp(page, newEmail("lead"), "Alex Lead");
  const email = newEmail("viewer");
  await page.getByRole("link", { name: "Team" }).click();
  await page.getByRole("button", { name: "Invite someone" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Role").selectOption("viewer");
  await page.getByRole("button", { name: "Send invitation" }).click();
  await expect(page.getByRole("cell", { name: email })).toBeVisible();

  const guest = await (await browser.newContext()).newPage();
  await guest.goto(await linkFromEmail(email, /http\S*\/invite\/\S*/));
  await fillSignUp(guest, "Vic Viewer");
  await guest.getByRole("button", { name: "Create account" }).click();
  await guest.getByRole("button", { name: "Join workspace" }).click();
  await expect(guest.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expect(guest.getByRole("complementary")).toContainText("Viewer");
  await expect(guest.getByRole("button", { name: "New project" })).toHaveCount(0);
  await openSupport(guest);
  await openDetails(guest);
  await expect(guest.getByLabel("Name", { exact: true })).toBeDisabled();
  await expect(guest.getByRole("button", { name: "Run simulation" })).toHaveCount(0);

  // The auth endpoints must hold too, not only the buttons.
  const origin = { origin: "http://localhost:3100" };
  const list = await guest.request.get("/api/auth/organization/list-invitations");
  expect(list.status()).toBe(404);
  const invite = await guest.request.post(
    "/api/auth/organization/invite-member",
    { headers: origin, data: { email: newEmail("extra"), role: "editor" } },
  );
  expect(invite.status()).toBe(403);

  await page.reload();
  await expect(page.getByRole("cell", { name: "Vic Viewer", exact: true }),
  ).toBeVisible();
});
