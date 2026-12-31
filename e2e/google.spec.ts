import { expect, test, type Page } from "@playwright/test";
import { noSideScroll } from "./helpers";

const BUTTON = "গুগল দিয়ে প্রবেশ করুন";

const START = /\/api\/auth\/google(\?|$)/;

/** Stands in for Google's own page: takes the app's redirect there and returns straight to the app. */
async function answerAs(page: Page, reply: (asked: URLSearchParams) => Record<string, string>) {
  await page.unroute(START);
  await page.route(START, async (route) => {
    const sent = await route.fetch({ maxRedirects: 0 });
    const google = new URL(sent.headers().location!);
    expect(google.origin).toBe("https://accounts.google.com");
    const asked = google.searchParams;
    await route.fulfill({ status: 302, headers: { ...sent.headers(), location: `${asked.get("redirect_uri")}?${new URLSearchParams(reply(asked))}` } });
  });
}
const person = (sub: string) => (q: URLSearchParams) => ({ state: q.get("state")!, code: `${q.get("nonce")}~${sub}` });

test("Google opens a new family account and returns to the page asked for", async ({ page }) => {
  await answerAs(page, person("e2e-1"));
  await page.goto("/login?next=/plan");
  await noSideScroll(page);
  await page.getByRole("link", { name: BUTTON }).click();
  await expect(page).toHaveURL(/\/plan$/);
  const cookies = await page.context().cookies();
  expect(cookies.find((c) => c.name === "sd_session")).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  expect(cookies.find((c) => c.name === "sd_google")).toBeUndefined();
  for (const path of ["/inbox", "/admin", "/office/review"]) expect((await page.goto(path))!.status(), path).toBe(404);
  await page.goto("/cases");
  await page.getByRole("button", { name: "বের হোন" }).first().click();
  await expect(page).toHaveURL(/\/login/);
});

test("cancelled, forged and outside returns open nothing", async ({ page }) => {
  await answerAs(page, (q) => ({ state: q.get("state")!, error: "access_denied" }));
  await page.goto("/login?next=/plan");
  await page.getByRole("link", { name: BUTTON }).click();
  await expect(page.getByRole("alert").filter({ hasText: "বাতিল হয়েছে" })).toBeVisible();
  await expect(page).toHaveURL(/next=%2Fplan/);

  await answerAs(page, (q) => ({ state: "forged", code: `${q.get("nonce")}~e2e-2` }));
  await page.getByRole("link", { name: BUTTON }).click();
  await expect(page.getByRole("alert").filter({ hasText: "করা যায়নি" })).toBeVisible();

  await answerAs(page, (q) => ({ state: q.get("state")!, code: "old-nonce~e2e-2" }));
  await page.getByRole("link", { name: BUTTON }).click();
  await expect(page.getByRole("alert").filter({ hasText: "করা যায়নি" })).toBeVisible();
  expect((await page.context().cookies()).find((c) => c.name === "sd_session")).toBeUndefined();

  await answerAs(page, person("e2e-2"));
  await page.goto("/api/auth/google?next=//evil.example");
  await expect(page).toHaveURL(/localhost:\d+\/cases$/);
});
