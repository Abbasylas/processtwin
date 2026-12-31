import { expect, type Page } from "@playwright/test";

export const password = "correct horse battery";
export const newEmail = (name: string) =>
  name + "-" + crypto.randomUUID().slice(0, 8) + "@example.com";

export async function signUp(page: Page, email: string, name = "Sam Rivera") {
  await page.goto("/sign-up");
  await fillSignUp(page, name);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
}
export async function fillSignUp(page: Page, name: string) {
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel(/^Password/).fill(password);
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
