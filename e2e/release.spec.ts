import { expect, test, type Locator, type Page } from "@playwright/test";
import { signIn } from "./helpers";

/** Moves focus with Tab only, as someone without a mouse would. */
async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Tab never reached ${target}`);
}

test("T10 and T11 a family finds a service and sends a request with the keyboard alone", async ({ page }) => {
  // Start from the first state, as before a demonstration. This also checks the admin reset.
  await signIn(page, "admin");
  await page.goto("/admin");
  await page.getByLabel("সব অনুরোধ মুছতে চাই").check();
  await page.getByRole("button", { name: "ডেমো আবার শুরু করুন" }).click();
  await expect(page.getByRole("status").filter({ hasText: /./ }).first()).toBeVisible();
  await signIn(page, "family2");
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "মূল লেখায় যান" })).toBeFocused();
  await page.keyboard.press("Enter");

  // One Tab stop for the whole group, then arrows, as radio buttons work everywhere.
  await tabTo(page, page.locator('input[name="kind"]:checked'));
  const school = page.getByRole("radio", { name: /স্কুল ও শিক্ষা/ });
  for (let i = 0; i < 6 && !(await school.isChecked()); i++) await page.keyboard.press("ArrowDown");
  await expect(school).toBeChecked();
  await tabTo(page, page.getByLabel("শিশুর বয়স"));
  await page.keyboard.type("8");
  await tabTo(page, page.getByLabel("এলাকা"));
  for (let i = 0; i < 8 && (await page.getByLabel("এলাকা").inputValue()) !== "savar"; i++) await page.keyboard.press("ArrowDown");
  await tabTo(page, page.getByLabel("ছবি দিয়ে যোগাযোগ"));
  await page.keyboard.press("Space");
  await tabTo(page, page.getByRole("button", { name: "সেবা খুঁজুন" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /সেবা মিলেছে/ })).toBeFocused();

  await tabTo(page, page.getByRole("link", { name: /সাধারণ ক্লাস/ }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/services\//);
  await tabTo(page, page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" }));
  const ring = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(ring).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/apply\//);
  await tabTo(page, page.getByLabel(/সম্মতি দিচ্ছি/));
  await page.keyboard.press("Space");
  await tabTo(page, page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/cases\/.+sent=1/);

  // T11: the request survives signing out, and the private page does not stay behind.
  const href = page.url().split("?")[0]!;
  await page.goto(href);
  const heading = await page.getByRole("heading", { level: 1 }).innerText();
  await page.getByRole("button", { name: "বের হোন" }).first().click();
  await expect(page).toHaveURL(/\/login/);
  await page.goBack();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: heading })).toHaveCount(0);
  await signIn(page, "family2");
  await page.goto(href);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
});
