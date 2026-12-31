import { expect, test, type Page } from "@playwright/test";
import { noSideScroll, signIn } from "./helpers";

async function findSchool(page: Page, budget: string) {
  await page.goto("/");
  await page.getByRole("radio", { name: /স্কুল ও শিক্ষা/ }).check();
  await page.getByLabel("শিশুর বয়স").fill("৮");
  await page.getByLabel("এলাকা").selectOption("savar");
  await page.getByLabel("ছবি দিয়ে যোগাযোগ").check();
  await page.getByLabel("সর্বোচ্চ খরচ, টাকায়").fill(budget);
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await expect(page.locator("#results")).toBeVisible();
}
const card = (page: Page, title: RegExp) => page.getByRole("article").filter({ has: page.getByRole("heading", { name: title }) });
const SCHOOL_B = /ছবি দিয়ে শেখার ছোট ক্লাস/;

test("H1 a fee gap leads to a separate fee question and back to the same school search", async ({ page }) => {
  await findSchool(page, "400");
  await expect(page.getByText("প্রতি মাসে আরও ৫০ টাকা লাগবে")).toHaveCount(1);
  await page.getByRole("link", { name: /ফি সহায়তা খুঁজুন/ }).click();
  await expect(page).toHaveURL(/\/aid\/[0-9a-f-]{36}$/);
  await expect(page.getByLabel("ছবি দিয়ে যোগাযোগ")).toBeChecked();
  await page.getByRole("button", { name: "সহায়তা খুঁজুন", exact: true }).click();
  await expect(page.locator("#results")).toBeFocused();
  await expect(page.getByText("আগে জেনে নিন", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /সহায়তার খোঁজ নিন/ })).toHaveCount(0);

  await page.getByLabel("আমি শুধু ফি সম্পর্কে জানতে চাই").check();
  await expect(page.locator("#results")).toHaveCount(0);
  await expect(page.getByText("এই খোঁজে থাকছে না: ছবি দিয়ে যোগাযোগ", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "সহায়তা খুঁজুন", exact: true }).click();
  await expect(page.getByRole("link", { name: /সহায়তার খোঁজ নিন/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: /সহায়তার খোঁজ নিন/ })).toBeVisible();

  // The school search is whole again, with the same card in focus.
  await page.getByRole("link", { name: "আগের স্কুলে ফিরুন" }).click();
  await expect(page.locator("#results")).toBeVisible();
  await expect(card(page, SCHOOL_B).getByRole("heading")).toBeFocused();
  await expect(page.getByLabel("সর্বোচ্চ খরচ, টাকায়")).toHaveValue("400");
  await expect(page.getByLabel("ছবি দিয়ে যোগাযোগ")).toBeChecked();
  await expect(page.getByRole("radio", { name: /স্কুল ও শিক্ষা/ })).toBeChecked();

  // The service page says the same, and the school stays closed to a request.
  await card(page, SCHOOL_B).getByRole("link", { name: /বিস্তারিত দেখুন/ }).click();
  await expect(page).toHaveURL(/\/services\//);
  await expect(page.getByText("প্রতি মাসে আরও ৫০ টাকা লাগবে")).toBeVisible();
  await expect(page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" })).toHaveCount(0);
  await page.goBack();
  await expect(card(page, SCHOOL_B).getByRole("heading")).toBeFocused();
});

test("H1 the fee question survives sign-in, needs new consent and is a case of its own", async ({ page }) => {
  await findSchool(page, "400");
  await page.getByRole("link", { name: /ফি সহায়তা খুঁজুন/ }).click();
  await page.getByLabel("আমি শুধু ফি সম্পর্কে জানতে চাই").check();
  await page.getByRole("button", { name: "সহায়তা খুঁজুন", exact: true }).click();
  await page.getByRole("link", { name: /সহায়তার খোঁজ নিন/ }).click();
  await page.getByRole("button", { name: /মীনার পরিবার/ }).click();
  await page.getByRole("main").getByRole("button", { name: "প্রবেশ করুন" }).click();
  await expect(page.getByLabel("শিশুর বয়স")).toHaveValue("৮");
  await expect(page.getByLabel("ছবি দিয়ে যোগাযোগ")).not.toBeChecked();
  await expect(page.getByLabel("সর্বোচ্চ খরচ, টাকায়")).toHaveCount(0);
  await expect(page.getByText("আর্থিক সহায়তা পাওয়া নিশ্চিত নয়", { exact: false })).toBeVisible();
  const send = page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" });
  await expect(send).toBeDisabled();
  await page.getByLabel(/সম্মতি দিচ্ছি/).check();
  await send.click();
  await expect(page).toHaveURL(/\/cases\/.+sent=aid/);
  await expect(page.getByRole("heading", { level: 1, name: "শিক্ষার খরচে সাহায্য" })).toBeVisible();
  await page.getByRole("link", { name: "আগের স্কুলে ফিরুন" }).click();
  await expect(card(page, SCHOOL_B).getByText("প্রতি মাসে আরও ৫০ টাকা লাগবে")).toBeVisible();

  // Signing out empties the tab, so the next person starts clean.
  await page.getByRole("button", { name: "বের হোন" }).click();
  await expect(page.getByText("আপনি বের হয়ে গেছেন।")).toBeVisible();
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k !== "sd-who" && k.startsWith("sd-")))).toEqual([]);
  await page.goto("/");
  await expect(page.getByLabel("সর্বোচ্চ খরচ, টাকায়")).toHaveValue("");
});
