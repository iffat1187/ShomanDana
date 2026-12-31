import { expect, test, type Page } from "@playwright/test";

/** Stands in for Google's own page and returns with the chosen account. */
async function chooseAccount(page: Page, account: string, change: (back: URL) => void = () => {}) {
  // The browser never follows the redirect to the real Google.
  await page.route(/\/api\/auth\/google(\?|$)/, async (route) => {
    const sent = await route.fetch({ maxRedirects: 0 });
    const url = new URL(sent.headers().location!);
    expect(url.origin).toBe("https://accounts.google.com");
    const asked = url.searchParams;
    expect(asked.get("scope")).toBe("openid");
    expect(asked.get("code_challenge_method")).toBe("S256");
    const back = new URL(asked.get("redirect_uri")!);
    back.search = new URLSearchParams({ state: asked.get("state")!, code: `${account}.${asked.get("nonce")}` }).toString();
    change(back);
    return route.fulfill({ status: 200, contentType: "text/html", body: `<a href="${back.toString().replace(/&/g, "&amp;")}">return</a>` });
  });
  await page.getByRole("link", { name: "Google দিয়ে প্রবেশ করুন" }).click();
  await page.getByRole("link", { name: "return" }).click();
}

test("a Google account opens a family account, keeps the page asked for, and finds it again", async ({ page, browser }) => {
  await page.goto("/login?next=/plan");
  await chooseAccount(page, "1001");
  await expect(page).toHaveURL(/\/plan$/);
  await page.goto("/cases");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText("পেজটি খোলা যাচ্ছে না")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await other.goto("/login");
  await chooseAccount(other, "1001");
  await expect(other).toHaveURL(/\/cases$/);

  const admin = await (await browser.newContext()).newPage();
  await admin.goto("/login");
  await admin.getByRole("button", { name: "admin", exact: false }).filter({ hasText: "ডেমো পরিচালক" }).click();
  await admin.getByRole("button", { name: "প্রবেশ করুন", exact: true }).click();
  await expect(admin).toHaveURL(/\/admin$/);
  await expect(admin.getByText(/google-[0-9a-f]{12}/)).toHaveCount(1);
});

test("a cancelled or tampered Google return signs nobody in", async ({ page }) => {
  await page.goto("/login");
  await chooseAccount(page, "1002", (back) => { back.search = new URLSearchParams({ state: back.searchParams.get("state")!, error: "access_denied" }).toString(); });
  await expect(page.getByText("Google দিয়ে প্রবেশ বাতিল হয়েছে")).toBeVisible();
  await page.unrouteAll();
  await chooseAccount(page, "1002", (back) => back.searchParams.set("state", "guessed"));
  await expect(page.getByText("Google দিয়ে প্রবেশ করা যায়নি")).toBeVisible();
  await page.unrouteAll();
  await chooseAccount(page, "1002", (back) => back.searchParams.set("code", "1002.old"));
  await expect(page.getByText("Google দিয়ে প্রবেশ করা যায়নি")).toBeVisible();
  await page.goto("/cases");
  await expect(page).toHaveURL(/\/login/);
});
