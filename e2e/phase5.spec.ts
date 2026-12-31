import { expect, test, type Page } from "@playwright/test";
import { inDays, noSideScroll, signIn } from "./helpers";

const DESK = "/office/review?tab=scribes";
async function answer(page: Page, start: string) {
  await page.getByLabel("পরীক্ষা কোন দিন?").fill(inDays(16));
  await page.getByLabel("লেখা শুরু হবে কখন?").fill(start);
  await page.getByRole("radio", { name: "দক্ষিণ কেন্দ্র (কাল্পনিক)" }).check();
  await page.getByLabel("কোন কক্ষে?").fill("1");
  await page.getByRole("radio", { name: "মূল গেট" }).check();
  await page.getByRole("button", { name: "আমার উত্তর রাখুন" }).click();
}

test("the office sees that a check is open and not the answers", async ({ page }) => {
  await signIn(page, "officer1");
  await page.goto(DESK);
  await expect(page.getByRole("region", { name: /^বাংলা ও গণিত,/ }).getByText("নির্ভুল", { exact: true })).toBeVisible();
});

test("T17: a mistake both people share is caught, and both must confirm", async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, "scribe3");
  await page.goto("/scribe/invites");
  await page.getByRole("link", { name: /নির্ভুল/ }).click();
  await page.waitForURL(/\/agreements\//);
  const check = new URL(page.url()).pathname;
  await answer(page, "14:00");
  await expect(page.getByText("আপনার উত্তর রাখা হয়েছে")).toBeVisible();

  await signIn(page, "candidate1");
  expect((await page.goto(check))!.status()).toBe(404);
  await signIn(page, "candidate2");
  await page.goto(check);
  await expect(page.getByText("উত্তর দেওয়া হয়েছে")).toHaveCount(1);
  expect(await page.content()).not.toMatch(/14:00|দুপুর ২/);
  await page.setViewportSize({ width: 360, height: 740 });
  await noSideScroll(page);
  await answer(page, "14:00");
  await expect(page.getByText("মেলেনি: শুরুর সময়")).toBeVisible();
  await noSideScroll(page);
  await expect(page.getByLabel("কোন কক্ষে?")).toHaveCount(0);
  await page.getByLabel("লেখা শুরু হবে কখন?").fill("10:00");
  await page.getByRole("button", { name: "আমার উত্তর রাখুন" }).click();
  await expect(page.getByText("আপনার উত্তর রাখা হয়েছে")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });

  await signIn(page, "scribe3");
  await page.goto(check);
  await page.getByText("শুধু লেখা").click();
  await page.getByLabel("লেখা শুরু হবে কখন?").fill("10:00");
  await page.getByRole("button", { name: "আমার উত্তর রাখুন" }).click();
  await page.getByRole("button", { name: "তথ্যগুলো ঠিক, আমি নিশ্চিত" }).click();
  await expect(page.getByText("আপনি নিশ্চিত করেছেন।", { exact: false })).toBeVisible();
  expect((await page.goto(`${check}/receipt`))!.status()).toBe(404);

  await signIn(page, "candidate2");
  await page.goto(check);
  await page.getByRole("button", { name: "তথ্যগুলো ঠিক, আমি নিশ্চিত" }).click();
  await page.getByRole("link", { name: "ছাপার কাগজ খুলুন" }).click();
  await expect(page.getByText("দুজনের উত্তর অফিসের বিজ্ঞপ্তির সঙ্গে মিলেছে")).toBeVisible();

  await signIn(page, "officer1");
  await page.goto("/office/review?tab=notices");
  const paper = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "বাংলা ও গণিত", exact: true }) });
  await paper.getByText("সংশোধন দিন").click();
  await paper.getByLabel("কক্ষ").fill("১৫");
  await paper.getByLabel("উৎস বা সংশোধনীর নম্বর").fill("নমুনা সংশোধনী ৭/খ");
  await paper.getByRole("button", { name: "নতুন সংস্করণ প্রকাশ করুন" }).click();
  await expect(paper.getByText("সংস্করণ ২", { exact: true })).toBeVisible();

  await signIn(page, "candidate2");
  await page.goto(`${check}/receipt`);
  await expect(page.getByText("পুরোনো কাগজ, ব্যবহার করবেন না")).toBeVisible();
  await page.goto(check);
  await expect(page.getByText("এই যাচাই আর চলে না")).toBeVisible();
});
