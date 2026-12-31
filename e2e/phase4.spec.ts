import { expect, test, type Page } from "@playwright/test";
import { inDays, noSideScroll, signIn } from "./helpers";

const DESK = "/office/review?tab=scribes";
const section = (page: Page, title: RegExp) => page.getByRole("region", { name: title });
const mine = (page: Page, title: RegExp) => section(page, title).getByRole("article").filter({ hasText: "বাড়তি ৩০ মিনিটসহ" });

async function invite(page: Page, title: RegExp, code: string, role: "primary" | "standby") {
  const row = mine(page, title).getByRole("listitem").filter({ has: page.getByRole("button", { name: new RegExp(`আমন্ত্রণ পাঠান.*${code}`) }) });
  await row.getByLabel(`${code} হবেন`).selectOption(role);
  await row.getByRole("button", { name: /আমন্ত্রণ পাঠান/ }).click();
  await expect(mine(page, title).getByText(`${role === "primary" ? "প্রধান" : "বিকল্প"}: ${code}`)).toBeVisible();
}
async function sayYes(page: Page, title: string) {
  const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).filter({ has: page.getByRole("button", { name: "উত্তর পাঠান" }) });
  await card.getByLabel("হ্যাঁ, পারব").check();
  await card.getByRole("button", { name: "উত্তর পাঠান" }).click();
  await expect(card).toHaveCount(0);
}
async function approveFirst(page: Page, title: RegExp, total: number) {
  const card = mine(page, title);
  await card.getByLabel("সিদ্ধান্ত", { exact: true }).first().selectOption("approved");
  await card.getByRole("button", { name: "সিদ্ধান্ত রাখুন" }).first().click();
  await expect(card.getByText("অনুমোদিত", { exact: true })).toHaveCount(total);
}

test("T16 and T19: a scribe is chosen, approved, leaves one duty, and the standby takes over only with consent", async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, "candidate1");
  const entry = await page.getByRole("link", { name: "এসএসসি নির্বাচনী পরীক্ষা (নমুনা)", exact: true }).getAttribute("href");
  await page.goto(`${entry}/support`);
  const option = async (code: string) => (await page.getByLabel("প্রধান শ্রুতিলেখক").getByRole("option", { name: new RegExp(code) }).getAttribute("value"))!;
  const [two, five] = [await option("শ্রু-০২"), await option("শ্রু-০৫")];
  await page.getByLabel("প্রধান শ্রুতিলেখক").selectOption(two);
  await page.getByLabel(/বিকল্প, তিনি না এলে/).selectOption(two);
  await page.getByRole("button", { name: "অফিসে জানান" }).click();
  await expect(page.getByText("প্রধান ও বিকল্প আলাদা মানুষ হতে হবে।")).toBeVisible();
  await page.getByLabel(/বিকল্প, তিনি না এলে/).selectOption(five);
  await page.getByRole("button", { name: "অফিসে জানান" }).click();
  await expect(page.getByText("অফিস এখনো কাউকে আমন্ত্রণ পাঠায়নি।").first()).toBeVisible();

  await signIn(page, "officer1");
  await page.goto(DESK);
  await expect(section(page, /^বাংলা,/).getByText("সবার জন্য একসঙ্গে ভাগ")).toBeVisible();
  await mine(page, /^বাংলা,/).getByText(/যাঁরা মিলছেন না/).click();
  await expect(mine(page, /^বাংলা,/).getByText(/শ্রু-০১.*এই সময়ে ব্যস্ত/)).toBeVisible();
  await expect(page.getByText("কথা দেওয়া")).toHaveCount(0);
  await invite(page, /^বাংলা,/, "শ্রু-০২", "primary");
  await invite(page, /^বাংলা,/, "শ্রু-০৫", "standby");
  await invite(page, /^গণিত,/, "শ্রু-০২", "primary");

  await signIn(page, "scribe2");
  await sayYes(page, "বাংলা");
  await expect(page.getByText("রাজি, অফিসের সিদ্ধান্ত বাকি")).toHaveCount(1);
  await expect(page.getByRole("button", { name: "উত্তর পাঠান" })).toHaveCount(1);
  await sayYes(page, "গণিত");
  await signIn(page, "scribe3");
  await sayYes(page, "বাংলা");

  await signIn(page, "officer1");
  await page.goto(DESK);
  const cards = mine(page, /^বাংলা,/);
  await approveFirst(page, /^বাংলা,/, 1);
  await approveFirst(page, /^বাংলা,/, 2);
  await cards.getByText("অনুশীলন ঠিক করুন").first().click();
  await cards.getByLabel("কখন", { exact: true }).first().fill(inDays(2, "11:00"));
  await cards.getByRole("button", { name: "অনুশীলন রাখুন" }).first().click();
  await expect(cards.getByText(/^অনুশীলন .*জানুয়ারি/)).toBeVisible();

  await signIn(page, "scribe2");
  const duty = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "বাংলা", exact: true }) });
  await expect(duty.getByText(/স্কুল খ, সম্পদকক্ষ/)).toBeVisible();
  await duty.getByText("এই দায়িত্ব ছাড়তে চাই").click();
  await duty.getByLabel(/শুধু এই দায়িত্ব ছাড়ছি/).check();
  await duty.getByRole("button", { name: "শুধু এটি ছাড়ুন" }).click();
  await expect(page.getByText("সরে গেছেন", { exact: true })).toBeVisible();
  await expect(page.getByRole("article").filter({ has: page.getByRole("heading", { name: "গণিত", exact: true }) })).toBeVisible();

  await signIn(page, "candidate1");
  await page.goto(`${entry}/support`);
  await expect(page.getByText("এখন শ্রুতিলেখক নেই, পরীক্ষা ঠিক আছে")).toBeVisible();
  await expect(page.getByText("পরীক্ষা কর্মকর্তা ১")).toBeVisible();

  await signIn(page, "officer1");
  await page.goto(DESK);
  await mine(page, /^বাংলা,/).getByRole("button", { name: "বিকল্পকে প্রধান হতে বলুন" }).click();
  await expect(page.getByText("দুজনের উত্তরের অপেক্ষা")).toBeVisible();
  await signIn(page, "scribe3");
  await page.getByLabel("রাজি", { exact: true }).check();
  await page.getByRole("button", { name: "জানান" }).click();
  await expect(page.getByText("পরীক্ষার্থীর উত্তর বাকি।", { exact: false })).toBeVisible();
  await signIn(page, "candidate1");
  await page.goto(`${entry}/support`);
  await page.getByLabel("রাজি", { exact: true }).check();
  await page.getByRole("button", { name: "জানান", exact: true }).click();
  await expect(page.getByText("এখন শ্রুতিলেখক নেই, পরীক্ষা ঠিক আছে")).toHaveCount(0);
  await expect(page.getByText("প্রধান: শ্রু-০৫")).toBeVisible();
});

test("a scribe's busy reason and evidence stay private", async ({ page }) => {
  await signIn(page, "scribe1");
  await page.goto("/scribe/calendar");
  await expect(page.getByText("আরেকজনের পরীক্ষায় কথা দেওয়া", { exact: false })).toBeVisible();
  await signIn(page, "verifier");
  await expect(page.getByText("স্কুলের প্রত্যয়নপত্র", { exact: false })).toBeVisible();
  await page.getByLabel("ফল", { exact: true }).first().selectOption("ok");
  await page.getByRole("button", { name: "ফল রাখুন" }).first().click();
  await expect(page.getByText("স্কুলের প্রত্যয়নপত্র", { exact: false })).toHaveCount(0);
  await signIn(page, "officer2");
  await page.goto(DESK);
  await expect(page.getByText("কেউ শ্রুতিলেখক চাননি")).toBeVisible();
  expect((await page.goto("/scribe/profile"))!.status()).toBe(404);
});

test("scribe pages fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await signIn(page, "scribe2");
  for (const path of ["/scribe/invites", "/scribe/calendar", "/scribe/profile"]) { await page.goto(path); await noSideScroll(page); }
  await signIn(page, "officer1");
  await page.goto(DESK);
  await noSideScroll(page);
});
