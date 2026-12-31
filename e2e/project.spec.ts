import { expect, test } from "@playwright/test";
import { newEmail, openDetails, openSupport, signUp } from "./helpers";

test("edit, run, compare and find it all again after a refresh", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  await signUp(page, newEmail("owner"));
  for (const example of [/Support surge/, /Parcel packing/, /[Cc]linic/])
    await expect(
      page.getByRole("table").getByRole("link", { name: example }).first(),
    ).toBeVisible();

  await openSupport(page);
  await openDetails(page);
  await page.getByLabel("Name", { exact: true }).fill("Help desk");
  await expect(page.getByText("All changes saved")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Help desk" })).toBeVisible();

  await openDetails(page);
  // Run straight after an edit: the run must use the edited model.
  await page.getByLabel("Name", { exact: true }).fill("Help desk two");
  await page.getByRole("button", { name: "Run simulation" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Run simulation" }).click();
  await expect(page).toHaveURL(/\/runs\/[\w-]+$/);
  await expect(
    page.getByRole("heading", { name: "Help desk two", level: 2 }),
  ).toBeVisible();

  await page.getByRole("link", { name: "Scenarios" }).click();
  await expect(page.getByText(/“Two specialists” finishes/)).toBeVisible();
  const option = page.getByLabel(/^How many/).last();
  await option.fill("3");
  await page.getByRole("button", { name: "Compare options" }).click();
  await expect(page).toHaveURL(/\/reports\/[\w-]+$/);
  await page.reload();
  await expect(page.getByText(/→ 3/).first()).toBeVisible();

  await page.getByRole("link", { name: "Automations" }).click();
  await page.getByRole("button", { name: "Run now" }).first().click();
  await expect(page.getByText("Automation finished.")).toBeVisible();
  expect(problems).toEqual([]);
});

test("a stale tab cannot overwrite newer work", async ({ page, context }) => {
  await signUp(page, newEmail("tabs"));
  await openSupport(page);
  await openDetails(page);
  const other = await context.newPage();
  await other.goto(page.url());
  await openDetails(other);
  await other.getByLabel("Name", { exact: true }).fill("Newer name");
  await expect(other.getByText("All changes saved")).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Older name");
  await expect(page.getByText(/Someone else changed this/)).toBeVisible();
  await other.reload();
  await expect(other.getByRole("heading", { name: "Newer name" })).toBeVisible();
});

test("every page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signUp(page, newEmail("phone"));
  await openSupport(page);
  const base = new URL(page.url()).pathname;
  for (const path of [
    "/projects",
    base,
    base + "/runs",
    base + "/scenarios",
    base + "/reports",
    base + "/automations",
    "/team",
    "/settings",
    "/help",
  ]) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, path + " scrolls sideways").toBeLessThanOrEqual(0);
  }
});
