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
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

export function inDays(n: number, time?: string): string {
  const day = new Date(Date.now() + 6 * 3_600_000 + n * 86_400_000).toISOString().slice(0, 10);
  return time ? `${day}T${time}` : day;
}
