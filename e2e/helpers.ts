import { expect, type Page } from "@playwright/test";

export const password = "correct horse battery";
export const newEmail = (name: string) =>
  name + "-" + crypto.randomUUID().slice(0, 8) + "@example.com";

export async function signUp(page: Page, email: string, name = "Sam Rivera") {
  await page.goto("/sign-up");
  await page.getByLabel("Email").fill(email);
  await finishSignUp(page, email, name);
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
}
/** From the filled-in email to an account, through the emailed link. */
export async function finishSignUp(page: Page, email: string, name: string) {
  await page.getByRole("button", { name: "Continue with email" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.goto(await linkFromEmail(email, /http\S*\/sign-up\/finish\S*/));
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
}
export async function openSupport(page: Page) {
  await page
    .getByRole("table")
    .getByRole("link", { name: /Support surge/ })
    .first()
    .click();
  await expect(page.getByRole("navigation", { name: "Project" })).toBeVisible();
}

export const openDetails = (page: Page) =>
  page.getByRole("button", { name: "Details" }).click();

/** Reads the newest message for an address from the local inbox. */
export async function linkFromEmail(address: string, pattern: RegExp) {
  const inbox = "http://127.0.0.1:" + (process.env.MAIL_UI_PORT ?? "8025");
  let link = "";
  await expect(async () => {
    const found = await fetch(
      inbox + "/api/v1/search?query=" + encodeURIComponent("to:" + address),
    ).then((response) => response.json());
    const message = await fetch(
      inbox + "/api/v1/message/" + found.messages[0].ID,
    ).then((response) => response.json());
    link = message.Text.match(pattern)?.[0] ?? "";
    expect(link).toBeTruthy();
  }).toPass({ timeout: 10_000 });
  return link;
}
