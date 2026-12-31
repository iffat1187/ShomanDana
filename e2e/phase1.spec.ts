import { expect, test } from "@playwright/test";
import { inDays, noSideScroll, signIn } from "./helpers";

test("a family is refused by one school and starts at another", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: /স্কুল ও শিক্ষা/ }).check();
  await page.getByLabel("শিশুর বয়স").fill("৮");
  await page.getByLabel("এলাকা").selectOption("savar");
  await page.getByLabel("ছবি দিয়ে যোগাযোগ").check();
  await page.getByLabel("সর্বোচ্চ খরচ, টাকায়").fill("৫০০");
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await expect(page.getByRole("heading", { name: "২টি সেবা মিলেছে, ২টিতে এখন অনুরোধ করা যায়" })).toBeVisible();

  await page.getByRole("link", { name: /সাধারণ ক্লাস/ }).click();
  await page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" }).click();
  await expect(page).toHaveURL(/login/);
  await page.getByRole("button", { name: /মীনার পরিবার/ }).click();
  await page.getByRole("main").getByRole("button", { name: "প্রবেশ করুন" }).click();

  // The search answers came along, and only the reviewed facts are listed.
  await expect(page.getByLabel("শিশুর বয়স")).toHaveValue("৮");
  await expect(page.getByText("৬–১০ বছর")).toBeVisible();
  const send = page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" });
  await expect(send).toBeDisabled();
  await page.getByLabel(/সম্মতি দিচ্ছি/).check();
  await send.click();
  await expect(page).toHaveURL(/\/cases\/.+sent=1/);
  const caseUrl = page.url().split("?")[0]!;

  await signIn(page, "family2");
  expect((await page.goto(caseUrl))!.status()).toBe(404);
  await signIn(page, "school-b");
  await expect(page.getByText("এখন কোনো অনুরোধ নেই")).toBeVisible();

  await signIn(page, "school-a");
  await expect(page.getByText("৬–১০ বছর")).toBeVisible();
  await page.getByRole("combobox", { name: "কারণ" }).selectOption("full");
  await page.getByRole("button", { name: "কারণসহ জানান" }).click();
  await expect(page.getByText("উত্তর পৌঁছেছে", { exact: false })).toBeVisible();

  await signIn(page, "family1");
  await page.goto(caseUrl);
  await page.getByRole("link", { name: /এটি বেছে নিন/ }).click();
  await page.getByLabel(/সম্মতি দিচ্ছি/).check();
  await page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" }).click();
  await expect(page.getByText("পৌঁছেছে", { exact: false }).first()).toBeVisible();

  await signIn(page, "school-b");
  await page.getByLabel("তারিখ ও সময়").fill(inDays(2, "10:00"));
  await page.getByRole("button", { name: "সময় পাঠান" }).click();
  await expect(page.getByText("পরিবারের কাছে পৌঁছেছে", { exact: false })).toBeVisible();

  await signIn(page, "family1");
  await page.goto(caseUrl);
  await page.getByRole("button", { name: "সেবা শুরু হয়েছে" }).click();
  await expect(page.getByText("আপনার নিশ্চিতকরণেই", { exact: false })).toBeVisible();
});

test("a family finds a scribe, and the next one when the first cannot come", async ({ page }) => {
  await page.goto("/scribes");
  await page.getByLabel("পরীক্ষার তারিখ").fill(inDays(10));
  await page.getByLabel("শিক্ষার্থীর শ্রেণি").selectOption("ssc");
  await page.getByRole("button", { name: "খুঁজুন" }).click();
  await page.getByRole("link", { name: /শ্রু-০১/ }).click();
  await page.getByRole("button", { name: /আরিফের পরিবার/ }).click();
  await page.getByRole("main").getByRole("button", { name: "প্রবেশ করুন" }).click();
  await page.getByLabel("শিশুর বয়স").fill("15");
  await page.getByLabel(/সম্মতি দিচ্ছি/).check();
  await page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" }).click();
  await expect(page).toHaveURL(/\/cases\/.+sent=1/);
  const caseUrl = page.url().split("?")[0]!;

  await signIn(page, "school-b");
  await page.getByRole("link", { name: /শ্রুতিলেখক সহায়তা/ }).click();
  await expect(page.getByText("শ্রু-০১")).toBeVisible();
  await page.getByRole("combobox", { name: "কারণ" }).selectOption("scribe_unavailable");
  await page.getByRole("button", { name: "কারণসহ জানান" }).click();
  await expect(page.getByText("উত্তর পৌঁছেছে", { exact: false })).toBeVisible();

  await signIn(page, "family2");
  await page.goto(caseUrl);
  await expect(page.getByRole("link", { name: /শ্রু-০১/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /শ্রু-০২/ })).toBeVisible();
});

test("a family takes back permission", async ({ page }) => {
  await signIn(page, "family1");
  await page.goto("/");
  await page.getByRole("radio", { name: /আবার স্কুলে ফেরা/ }).check();
  await page.getByLabel("শিশুর বয়স").fill("12");
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await page.getByRole("link", { name: /নমনীয় সময়ে/ }).click();
  await page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" }).click();
  await page.getByLabel(/সম্মতি দিচ্ছি/).check();
  await page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" }).click();
  await page.getByText("অনুমতি তুলে নিন").click();
  await page.getByLabel("আমি বুঝেছি").check();
  await page.getByRole("button", { name: "হ্যাঁ, তুলে নিন" }).click();
  await expect(page.getByText("এখন কোনো প্রতিষ্ঠান আপনার তথ্য খুলতে পারে না।")).toBeVisible();
  await signIn(page, "learning-d");
  await expect(page.getByText("এখন কোনো অনুরোধ নেই")).toBeVisible();
});

test("private pages need the right account", async ({ page }) => {
  await page.goto("/cases");
  await expect(page).toHaveURL(/login\?next=%2Fcases/);
  await signIn(page, "school-a");
  expect((await page.goto("/cases"))!.status()).toBe(404);
  await signIn(page, "family1");
  expect((await page.goto("/inbox"))!.status()).toBe(404);
});

test("guided questions keep earlier answers, in English too", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "এক এক করে জিজ্ঞাসা করুন" }).click();
  await page.getByRole("radio", { name: /থেরাপি/ }).check();
  await page.getByRole("button", { name: "পরের প্রশ্ন" }).click();
  await page.getByRole("button", { name: "এটি বাদ দিন" }).click();
  await page.getByRole("button", { name: "আগের প্রশ্ন" }).click();
  await page.getByRole("button", { name: "English" }).click();
  await page.getByLabel("Child's age").fill("7");
  await page.getByRole("button", { name: "Previous question" }).click();
  await expect(page.getByRole("radio", { name: /Therapy/ })).toBeChecked();
});

test("pages fit a 360px phone and doubled text", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", "/scribes", "/docs", "/login", "/settings"]) { await page.goto(path); await noSideScroll(page); }
  await signIn(page, "family1");
  await page.goto("/cases"); await noSideScroll(page);
  await page.locator("main a[href^='/cases/']").first().click();
  await page.waitForURL(/cases\/.+/); await noSideScroll(page);
  await page.goto("/settings");
  await page.getByLabel("আরও বড়").check();
  await page.goto("/"); await noSideScroll(page);
});
