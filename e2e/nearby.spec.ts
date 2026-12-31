import { expect, test, type Page } from "@playwright/test";
import { inDays, noSideScroll, signIn } from "./helpers";

/** No test may load real map pictures, so a one-colour tile stands in for them. */
const TILE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFhAJ/wlseKgAAAABJRU5ErkJggg==", "base64");
let tiles: { referer?: string }[] = [], seen: string[] = [], blocked: string[] = [];
test.beforeEach(async ({ page }) => {
  tiles = []; seen = []; blocked = [];
  page.on("console", (m) => { if (/Content Security Policy|Permissions policy/i.test(m.text())) blocked.push(m.text()); });
  page.on("request", (r) => { seen.push(`${r.url()} ${r.postData() ?? ""}`); });
  await page.route("https://tile.openstreetmap.org/**", async (route) => { tiles.push({ referer: (await route.request().allHeaders()).referer }); await route.fulfill({ contentType: "image/png", body: TILE }); });
});

const SCHOOL_E = "স্কুল ঙ (কাল্পনিক)", SCHOOL_B = "স্কুল খ (কাল্পনিক)", SCHOOL_F = "স্কুল চ (কাল্পনিক)", SCHOOL_H = "স্কুল জ (কাল্পনিক)";
async function findScribes(page: Page, days = 12) {
  await page.getByLabel("পরীক্ষার তারিখ").fill(inDays(days));
  await page.getByLabel("শিক্ষার্থীর শ্রেণি").selectOption("ssc");
  await page.getByRole("button", { name: "খুঁজুন" }).click();
  await expect(page.getByRole("heading", { name: /সাহায্য করতে পারেন/ })).toBeVisible();
}
const order = (page: Page) => page.getByRole("list", { name: "দূরত্ব জানা স্কুল" }).locator(":scope > li > div h3").allTextContents();

/** Stands in for the browser's location, and counts watchers. */
async function fakePlace(page: Page, mode: "ok" | "denied" | "none") {
  await page.addInitScript((mode) => {
    const w = window as unknown as Record<string, unknown>;
    if (mode === "none") { Object.defineProperty(Navigator.prototype, "geolocation", { value: undefined, configurable: true }); delete (Navigator.prototype as unknown as Record<string, unknown>).geolocation; return; }
    let next = 1; const watchers = new Map<number, PositionCallback>();
    const make = (lat: number, lng: number, accuracy: number) => ({ coords: { latitude: lat, longitude: lng, accuracy }, timestamp: 0 }) as GeolocationPosition;
    w.watchers = watchers; w.asks = 0;
    w.moveTo = (lat: number, lng: number, accuracy = 20) => watchers.forEach((f) => f(make(lat, lng, accuracy)));
    Object.defineProperty(Navigator.prototype, "geolocation", { configurable: true, value: {
      getCurrentPosition: (ok: PositionCallback, bad: PositionErrorCallback) => { w.asks = Number(w.asks) + 1; w.late = ok; setTimeout(() => mode === "denied" ? bad({ code: 1 } as GeolocationPositionError) : ok(make(23.901234, 90.317654, 20)), 20); },
      watchPosition: (ok: PositionCallback) => { watchers.set(next, ok); return next++; },
      clearWatch: (id: number) => watchers.delete(id),
    } });
  }, mode);
}
const watchers = (page: Page) => page.evaluate(() => (window as unknown as { watchers: Map<number, unknown> }).watchers.size);

test("two schools can help, and each scribe goes with their own school", async ({ page }) => {
  await page.goto("/scribes");
  // This date is used up here, because a sent request takes the scribe for that day.
  await findScribes(page, 10);
  await expect(page.getByRole("heading", { name: SCHOOL_B })).toBeVisible();
  await expect(page.getByRole("heading", { name: SCHOOL_E })).toBeVisible();
  await expect(page.getByText("মেয়াদ শেষ হওয়া ডেস্ক")).toHaveCount(0);
  const a = await page.getByRole("link", { name: /অনুরোধ করুন ?: শ্রু-০১/ }).getAttribute("href"), b = await page.getByRole("link", { name: /অনুরোধ করুন ?: শ্রু-১১/ }).getAttribute("href");
  // The nearest school has nobody free, so it stays behind the ones that can help.
  await page.getByLabel("পরীক্ষাকেন্দ্র বা এলাকা").selectOption("centre:N");
  expect(await order(page)).toEqual([SCHOOL_B, SCHOOL_E, SCHOOL_F]);
  await expect(page.getByText("উত্তর কেন্দ্র (কাল্পনিক) থেকে, সরলরেখায়", { exact: false })).toBeVisible();
  await page.getByLabel("পরীক্ষাকেন্দ্র বা এলাকা").selectOption("area:ashulia");
  expect(await order(page)).toEqual([SCHOOL_E, SCHOOL_B, SCHOOL_F]);
  await expect(page.getByText("আশুলিয়া এলাকার আনুমানিক মাঝখান")).toBeVisible();
  // A place we do not know stays in a list of its own.
  await expect(page.locator("li", { has: page.getByRole("heading", { name: SCHOOL_H }) }).getByText("দূরত্ব জানা নেই").first()).toBeVisible();
  await page.getByLabel("কত দূরের মধ্যে").selectOption("2");
  expect(await order(page)).toEqual([SCHOOL_E]);
  await page.getByLabel("পরীক্ষাকেন্দ্র বা এলাকা").selectOption("area:mirpur");
  await expect(page.getByText("২ কিমির মধ্যে কোনো স্কুল নেই")).toBeVisible();
  await page.getByRole("button", { name: "সব দূরত্ব দেখুন" }).click();
  expect((await order(page)).length).toBe(3);

  await signIn(page, "family2");
  await page.goto(`${a!.split("?")[0]}?${b!.split("?")[1]}`);
  await expect(page.getByText("বেছে নেওয়া শ্রুতিলেখক এই স্কুলের নন")).toBeVisible();
  await expect(page.getByText("শ্রু-১১")).toHaveCount(0);
  await page.goto(b!);
  await expect(page.getByText(SCHOOL_E).first()).toBeVisible();
  await page.getByLabel("শিশুর বয়স").fill("15");
  await page.getByLabel(/সম্মতি দিচ্ছি/).check();
  await page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" }).click();
  await expect(page).toHaveURL(/\/cases\/.+sent=1/);
  await expect(page.getByText(SCHOOL_E).first()).toBeVisible();
});

test("a position is used once or followed, stopped, and never leaves the page", async ({ page }) => {
  await fakePlace(page, "ok");
  // Client navigation from home has to work too, so the header is set for every page.
  await page.goto("/");
  await page.getByRole("navigation", { name: "প্রধান মেনু" }).getByRole("link", { name: "শ্রুতিলেখক" }).click();
  await findScribes(page);
  expect(await page.evaluate(() => (window as unknown as { asks: number }).asks)).toBe(0);
  await page.getByRole("button", { name: "আমার কাছাকাছি" }).click();
  await page.getByRole("button", { name: "একবার অবস্থান নিন" }).click();
  await expect(page.getByText("একবার নেওয়া অবস্থান ব্যবহার হচ্ছে")).toBeVisible();
  expect(await order(page)).toEqual([SCHOOL_E, SCHOOL_B, SCHOOL_F]);
  await page.getByRole("button", { name: "আমার কাছাকাছি" }).click();
  await page.getByRole("button", { name: "অবস্থান হালনাগাদ রাখুন" }).click();
  expect(await watchers(page)).toBe(1);
  const move = (lat: number, lng: number, accuracy?: number) => page.evaluate(([a, b, c]) => (window as unknown as { moveTo: (...n: (number | undefined)[]) => void }).moveTo(a, b, c), [lat, lng, accuracy] as const);
  await move(23.841234, 90.271234);
  await expect.poll(() => order(page)).toEqual([SCHOOL_B, SCHOOL_E, SCHOOL_F]);
  await move(23.901234, 90.317654, 3000);
  await expect.poll(() => order(page)).toEqual([SCHOOL_E, SCHOOL_B, SCHOOL_F]);
  await expect(page.getByText("প্রায় ৩ কিমি এদিক-ওদিক হতে পারে", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "মানচিত্র দেখান" }).click();
  await expect(page.locator(".pin")).toHaveCount(3);
  expect(await watchers(page)).toBe(1);
  await page.getByRole("button", { name: "থামান ও মুছুন" }).click();
  expect(await watchers(page)).toBe(0);
  await expect(page.getByText("অবস্থান মুছে ফেলা হয়েছে।")).toBeVisible();
  // A late answer after stopping changes nothing.
  await page.evaluate(() => (window as unknown as { late: PositionCallback }).late({ coords: { latitude: 23.9, longitude: 90.3, accuracy: 5 } } as GeolocationPosition));
  await expect(page.getByText("আপনার এখনকার অবস্থান")).toHaveCount(0);
  // Following ends when the page is left.
  await page.getByRole("button", { name: "আমার কাছাকাছি" }).click();
  await page.getByRole("button", { name: "অবস্থান হালনাগাদ রাখুন" }).click();
  expect(await watchers(page)).toBe(1);
  await page.getByRole("navigation", { name: "প্রধান মেনু" }).getByRole("link", { name: "প্রতিষ্ঠান" }).click();
  await expect(page.getByRole("heading", { name: "প্রতিষ্ঠান খুঁজুন" })).toBeVisible();
  expect(await watchers(page)).toBe(0);
  const kept = await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, location.href]));
  for (const text of [...seen, kept]) expect(text).not.toMatch(/23\.9012|90\.3176|23\.8412|90\.2712/);
  expect(blocked).toEqual([]);
});

test("a refused or missing location leaves the search usable", async ({ page, browser }) => {
  await fakePlace(page, "denied");
  await page.goto("/scribes");
  await page.getByRole("button", { name: "আমার কাছাকাছি" }).click();
  await page.getByRole("button", { name: "একবার অবস্থান নিন" }).click();
  await expect(page.getByText("অবস্থানের অনুমতি পাওয়া যায়নি", { exact: false })).toBeVisible();
  await findScribes(page);
  const other = await browser.newPage();
  await fakePlace(other, "none");
  await other.goto("/institutions");
  await other.getByRole("button", { name: "আমার কাছাকাছি" }).click();
  await other.getByRole("button", { name: "একবার অবস্থান নিন" }).click();
  await expect(other.getByText("এই ব্রাউজারে অবস্থান নেওয়া যায় না", { exact: false })).toBeVisible();
  await expect(other.getByRole("list", { name: "প্রতিষ্ঠানের তালিকা" })).toBeVisible();
  await other.close();
});

test("the list and the map show the same branches", async ({ page }) => {
  await page.goto("/institutions");
  await expect(page.getByText("৮টি প্রতিষ্ঠান, ৮টি শাখা", { exact: false })).toBeVisible();
  // Nothing is asked of the map server before the person agrees.
  expect(tiles).toEqual([]);
  await page.getByRole("button", { name: "মানচিত্র দেখান" }).click();
  await expect(page.locator(".pin")).toHaveCount(7);
  await expect.poll(() => tiles.length).toBeGreaterThan(0);
  expect(tiles.every((t) => t.referer === "http://localhost:3102/")).toBe(true);
  await expect(page.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
  await expect(page.getByText("চিহ্নগুলো ডেমোর জন্য বানানো", { exact: false })).toBeVisible();
  await expect(page.locator('a[href*="google.com/maps"]')).toHaveCount(0);

  const cards = page.locator("li[data-branch]");
  const pin = page.locator(".pin", { has: page.locator("svg") }).and(page.locator(`[aria-label^="${SCHOOL_F}"]`));
  await pin.focus();
  await page.keyboard.press("Enter");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await expect(pin).toBeFocused();
  await expect(cards.filter({ hasText: SCHOOL_F })).toHaveClass(/border-teal/);
  await page.getByLabel("দরকারি সুবিধা").selectOption("sign");
  await expect(page.locator(".pin")).toHaveCount(1);
  await expect(cards).toHaveCount(1);
  await expect(page.getByText("এই শাখার আরও ১টি সেবা আপনার বাছাইয়ে মেলেনি।").first()).toBeVisible();
  await page.getByLabel("খরচ").selectOption("free");
  await expect(page.getByText("এমন সেবা পাওয়া যায়নি")).toBeVisible();
  await page.getByRole("button", { name: "বাছাই মুছুন" }).click();
  await page.getByLabel("নাম বা এলাকা").fill("ধামরাই");
  await expect(cards).toHaveCount(1);
  await expect(page.locator(".pin")).toHaveCount(0);
  await expect(page.getByText("অবস্থান জানা নেই, তাই মানচিত্রে দেখানো যায় না", { exact: false })).toBeVisible();
  await page.getByLabel("নাম বা এলাকা").fill("");
  await expect(page.locator(".pin[aria-pressed=true]")).toHaveCount(1);

  // The exam answers stay in this tab while the school comes along in the address.
  await page.evaluate(() => sessionStorage.setItem("sd-draft", JSON.stringify({ examOn: new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10), level: "ssc", language: "bn" })));
  await cards.filter({ hasText: SCHOOL_E }).getByRole("link", { name: /শ্রুতিলেখক খুঁজুন/ }).click();
  await expect(page).toHaveURL(/\/scribes\?branch=[0-9a-f-]+$/);
  await expect(page.getByLabel("শিক্ষার্থীর শ্রেণি")).toHaveValue("ssc");
  await page.getByRole("button", { name: "খুঁজুন" }).click();
  await expect.poll(() => order(page)).toEqual([SCHOOL_E]);
  await page.getByRole("button", { name: "সব স্কুল দেখুন" }).click();
  expect((await order(page)).length).toBe(3);
  expect(blocked).toEqual([]);
});

test("a blocked map says so and the list still works", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) => route.abort());
  await page.goto("/institutions");
  await page.getByRole("button", { name: "মানচিত্র দেখান" }).click();
  await expect(page.getByText("মানচিত্রের ছবি আসছে না", { exact: false })).toBeVisible();
  await expect(page.locator(".pin")).toHaveCount(7);
  await page.locator("li[data-branch]").first().getByRole("link").first().click();
  await expect(page).toHaveURL(/\/services\//);
  await page.getByText("মানচিত্রে এলাকা দেখুন").click();
  await expect(page.locator(".pin")).toHaveCount(1);
});

for (const dark of [false, true]) test(`phones switch between list and map${dark ? " in dark colours at the largest text" : ""}`, async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 760 }, baseURL: "http://localhost:3102", hasTouch: true });
  if (dark) await context.addCookies([{ name: "sd_theme", value: "dark", url: "http://localhost:3102" }, { name: "sd_text", value: "xl", url: "http://localhost:3102" }]);
  await context.route("https://tile.openstreetmap.org/**", (route) => route.fulfill({ contentType: "image/png", body: TILE }));
  const page = await context.newPage();
  await page.goto("/institutions");
  await noSideScroll(page);
  await page.getByRole("button", { name: "মানচিত্র", exact: true }).click();
  await page.getByRole("button", { name: "মানচিত্র দেখান" }).click();
  await expect(page.locator(".pin")).toHaveCount(7);
  await noSideScroll(page);
  await page.locator(`.pin[aria-label^="${SCHOOL_E}"]`).click();
  await expect(page.getByRole("region", { name: "বেছে নেওয়া প্রতিষ্ঠান" }).getByRole("heading", { name: SCHOOL_E })).toBeVisible();
  await page.getByRole("button", { name: "তালিকা", exact: true }).click();
  await page.locator("li[data-branch]").filter({ hasText: SCHOOL_B }).getByRole("button", { name: /মানচিত্রে দেখুন/ }).click();
  await expect(page.getByRole("region", { name: "বেছে নেওয়া প্রতিষ্ঠান" })).toBeFocused();
  await page.goto("/scribes");
  await findScribes(page);
  await noSideScroll(page);
  await context.close();
});
