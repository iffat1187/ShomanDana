import { expect, type Page } from "@playwright/test";
import { DEMO_PASSWORD } from "../src/domain/demo";

export async function signIn(page: Page, username: string) {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByLabel("ব্যবহারকারীর নাম").fill(username);
  await page.getByLabel("পাসওয়ার্ড", { exact: true }).fill(DEMO_PASSWORD);
  await page.keyboard.press("Enter");
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

/** Nothing on the page may be wider than the screen. */
export async function noSideScroll(page: Page) {
  const wide = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= width) return [];
    return [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > width).map((e) => `${e.tagName} ${e.className} ${e.textContent?.slice(0, 40)}`);
  });
  expect(wide).toEqual([]);
}

export function inDays(n: number, time?: string): string {
  const day = new Date(Date.now() + 6 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
  return time ? `${day}T${time}` : day;
}
