import { expect, test } from "@playwright/test";
import { noSideScroll, signIn } from "./helpers";

const TILE = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFhAJ/wlseKgAAAABJRU5ErkJggg==", "base64");
const CRP = "সিআরপি সাভার ও উইলিয়াম অ্যান্ড মেরি টেইলর স্কুল";
test.beforeEach(({ page }) => page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ contentType: "image/png", body: TILE })));

test("a visitor finds real places by filter, pin and list without signing in", async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { asked: number }; w.asked = 0; for (const f of ["getCurrentPosition", "watchPosition"]) Object.defineProperty(Geolocation.prototype, f, { value: () => { w.asked++; } }); });
  await page.goto("/");
  await page.getByRole("navigation", { name: "প্রধান মেনু" }).getByRole("link", { name: "মানচিত্র", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "শিক্ষা ও চিকিৎসাসেবার মানচিত্র" })).toBeVisible();
  // The list works before the map pictures are allowed.
  await page.getByText("তালিকা দেখুন").click();
  const items = page.getByRole("list", { name: "প্রতিষ্ঠানের তালিকা" }).getByRole("listitem");
  await expect(items).toHaveCount(20);
  await page.getByRole("button", { name: "মানচিত্র দেখান" }).click();
  const pins = page.locator(".pin");
  await expect(pins).toHaveCount(20);
  await page.getByRole("button", { name: "শিক্ষা ৫", exact: true }).click();
  await expect(pins).toHaveCount(5);
  await expect(items).toHaveCount(5);
  await expect(items.filter({ hasText: CRP })).toHaveCount(1);
  await page.getByRole("button", { name: "চিকিৎসা ও পুনর্বাসন ১৮" }).click();
  await expect(pins).toHaveCount(18);
  await expect(items.filter({ hasText: CRP })).toHaveCount(1);

  const pin = page.locator(`.pin[aria-label^="${CRP}"]`), card = page.getByRole("region", { name: CRP });
  await pin.focus();
  await page.keyboard.press("Enter");
  await expect(card).toBeFocused();
  await expect(card.getByText("শিশু পুনর্বাসন ও থেরাপি")).toBeVisible();
  await expect(card.getByRole("link", { name: /ম্যাপে খুলুন/ })).toHaveAttribute("href", "https://www.google.com/maps/search/?api=1&query=23.85625%2C90.26591");
  await expect(card.getByRole("link", { name: /পিনের উৎস/ })).toHaveAttribute("href", "https://mapcarta.com/N621454326");
  await expect(card.getByRole("link", { name: /সেবার তথ্য/ })).toHaveCount(3);
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await expect(pin).toBeFocused();

  await items.filter({ hasText: "ঢাকা মেডিকেল কলেজ হাসপাতাল" }).getByRole("button").click();
  const dmch = page.getByRole("region", { name: "ঢাকা মেডিকেল কলেজ হাসপাতাল" });
  await expect(dmch.getByText("শিশু বিকাশ কেন্দ্র", { exact: true })).toBeVisible();
  await expect(dmch.getByText("CDC")).toHaveCount(0);
  // A choice that the next filter hides is cleared.
  await page.getByRole("button", { name: "শিক্ষা ৫", exact: true }).click();
  await expect(dmch).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);
  await signIn(page, "school-a");
  await page.goto("/map");
  await expect(page.getByRole("button", { name: "সব ২০" })).toBeVisible();
});

test("the map page fits a small phone and opens details from the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/map");
  await page.getByRole("button", { name: "মানচিত্র দেখান" }).click();
  await expect(page.locator(".pin")).toHaveCount(20);
  await page.locator('.pin[aria-label^="খুলনা"]').click();
  const card = page.getByRole("region", { name: "খুলনা মেডিকেল কলেজ হাসপাতাল" });
  await expect(card).toBeInViewport();
  await noSideScroll(page);
  await card.getByRole("button", { name: "বন্ধ করুন" }).click();
  await expect(card).toHaveCount(0);
});
