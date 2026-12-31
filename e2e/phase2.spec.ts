import { expect, test, type Page } from "@playwright/test";
import { inDays, noSideScroll, signIn } from "./helpers";

async function request(page: Page, title: RegExp, age: string) {
  await page.goto("/");
  await page.getByLabel("শিশুর বয়স").fill(age);
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" }).click();
  await page.getByLabel(/সম্মতি দিচ্ছি/).check();
  await page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" }).click();
  await expect(page).toHaveURL(/\/cases\/.+sent=1/);
  return page.url().split("?")[0]!;
}

test("a family lets a worker help, then stops it", async ({ page }) => {
  await signIn(page, "family1");
  const url = await request(page, /নমনীয় সময়ে/, "13");
  await page.getByText("সাহায্য নিন", { exact: true }).click();
  await page.getByLabel("এটুকু দেখাতে রাজি").check();
  await page.getByRole("button", { name: "অনুমতি দিন" }).click();
  await expect(page.getByText("সমাজকর্মী রুনা")).toBeVisible();

  await signIn(page, "worker");
  const card = page.getByRole("article").filter({ hasText: "উত্তরের সময়" });
  await card.getByLabel("কী করলেন").selectOption("called");
  await card.getByLabel("ছোট নোট").fill("কাল আবার ফোন করব");
  await card.getByRole("button", { name: "খোঁজ লিখে রাখুন" }).click();
  await expect(page.getByText("রাখা হয়েছে।", { exact: false })).toBeVisible();
  expect((await page.goto(url))!.status()).toBe(404);

  await signIn(page, "family1");
  await page.goto(url);
  await expect(page.getByText("কাল আবার ফোন করব", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "সাহায্য বন্ধ করুন" }).click();
  await expect(page.getByText("সাহায্য নিন", { exact: true })).toBeVisible();
  await signIn(page, "worker");
  await expect(page.getByText("উত্তরের সময়")).toHaveCount(0);
});

test("a worker searches for a child without a phone and cannot send", async ({ page }) => {
  await signIn(page, "worker");
  await page.getByRole("radio", { name: /আবার স্কুলে ফেরা/ }).check();
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await page.getByRole("link", { name: /নমনীয় সময়ে/ }).click();
  await expect(page.getByText("কাগজপত্র বা ফোন ছাড়াই আসা যায়", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" })).toHaveCount(0);
});

test("a family's correction reaches a verifier without changing the price", async ({ page }) => {
  await signIn(page, "family1");
  await page.goto("/");
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await page.getByRole("link", { name: /ছোট ক্লাস/ }).click();
  await page.waitForURL(/services/);
  const url = page.url();
  await expect(page.getByText("পাশের গেটে ঢালু পথ", { exact: false })).toBeVisible();
  await page.getByText("ঠিক তথ্য জানান").click();
  await page.getByLabel("কোন তথ্য").selectOption("fee");
  await page.getByLabel("ঠিক তথ্য কী").fill("এখন ৫২০ টাকা নেয়");
  await page.getByRole("button", { name: "যাচাইকারীকে পাঠান" }).click();
  await expect(page.getByText("যাচাইকারীর কাছে পৌঁছেছে", { exact: false })).toBeVisible();

  await signIn(page, "verifier");
  await expect(page.getByText("আপনি সরে দাঁড়িয়েছেন")).toBeVisible();
  const card = page.getByRole("article").filter({ hasText: "এখন ৫২০ টাকা নেয়" });
  await card.getByLabel("সিদ্ধান্ত").selectOption("confirmed");
  await card.getByLabel("কী দেখে বুঝলেন").fill("রসিদ দেখা হয়েছে");
  await card.getByRole("button", { name: "সিদ্ধান্ত রাখুন" }).click();
  await expect(card).toHaveCount(0);

  await page.context().clearCookies();
  await page.goto(url);
  await expect(page.getByText("মাসে ৪৫০ টাকা")).toBeVisible();
  await expect(page.getByText("কিছু তথ্য বদলেছে")).toBeVisible();
  await expect(page.getByText("৫২০")).toHaveCount(0);
});

test("a private report reaches one safety officer", async ({ page }) => {
  await signIn(page, "family1");
  await page.goto("/report");
  await page.getByLabel("কী ঘটেছে").selectOption("privacy");
  await page.getByLabel("সংক্ষেপে লিখুন").fill("ছবি তুলে গ্রুপে দেওয়া হয়েছে");
  await page.getByRole("button", { name: "গোপনে পাঠান" }).click();
  await expect(page.getByText("তথ্য ফাঁস হয়েছে").last()).toBeVisible();
  await signIn(page, "safety2");
  await expect(page.getByText("আপনার কাছে কোনো অভিযোগ নেই")).toBeVisible();
  await signIn(page, "safety1");
  const card = page.getByRole("article").filter({ hasText: "ছবি তুলে" });
  await card.getByLabel("কী করেছেন").fill("ছবি সরানো হয়েছে");
  await card.getByLabel("এখন অবস্থা").selectOption("resolved");
  await card.getByRole("button", { name: "পদক্ষেপ রাখুন" }).click();
  await expect(card.getByText("শেষ হয়েছে").first()).toBeVisible();
});

test("a plan keeps goals, tasks and honest totals", async ({ page }) => {
  await signIn(page, "family1");
  await page.goto("/plan");
  await page.getByLabel("কী চান").fill("স্কুলে নিয়মিত যাওয়া");
  await page.getByLabel("কোন ধরনের সাহায্য").selectOption("education");
  await page.getByRole("button", { name: "লক্ষ্য যোগ করুন" }).click();
  await expect(page.getByRole("heading", { name: "স্কুলে নিয়মিত যাওয়া" })).toBeVisible();
  await page.getByText("কাজ যোগ করুন").click();
  await page.getByLabel("কাজ", { exact: true }).fill("ভর্তি ফরম আনা");
  await page.getByLabel("শেষ তারিখ").fill(inDays(3));
  await page.getByRole("button", { name: "কাজটি রাখুন" }).click();
  await page.getByRole("button", { name: "শেষ হয়েছে: ভর্তি ফরম আনা" }).click();
  await expect(page.getByRole("button", { name: "আবার খুলুন: ভর্তি ফরম আনা" })).toBeVisible();
  await page.getByText("খরচ বা সহায়তা যোগ করুন").click();
  for (const [label, kind, amount] of [["বেতন", "cost", "৫০০"], ["বৃত্তি", "support", "২০০"], ["ভ্যান ভাড়া", "cost", ""]] as const) {
    await page.getByLabel("কিসের জন্য").fill(label);
    await page.getByLabel("ধরন", { exact: true }).selectOption(kind);
    await page.getByLabel("টাকা", { exact: true }).fill(amount);
    await page.getByRole("button", { name: "যোগ করুন", exact: true }).click();
    await expect(page.getByRole("button", { name: new RegExp(`^মুছুন.*${label}`) })).toBeVisible();
  }
  const total = page.getByRole("region", { name: "সব মিলিয়ে খরচ" });
  await expect(total).toContainText("৫০০ টাকা + অজানা");
  await expect(total).toContainText("২০০ টাকা সহায়তা এখনো নিশ্চিত নয়");
});

test("questions get checked facts or a person", async ({ page }) => {
  await page.goto("/guide");
  await page.getByLabel("আপনার প্রশ্ন").fill("ছবি দিয়ে পড়ায় এমন স্কুল আছে?");
  await page.getByRole("button", { name: "উত্তর খুঁজুন" }).click();
  await expect(page.getByText("উৎস: স্কুল খ", { exact: false })).toBeVisible();
  await page.getByLabel("আপনার প্রশ্ন").fill("কোন ওষুধ খাওয়াব?");
  await page.getByRole("button", { name: "উত্তর খুঁজুন" }).click();
  await expect(page.getByText("সরাসরি যেতে পারেন")).toBeVisible();
  await page.goto("/resources?format=picture");
  await expect(page.getByText("পানি খাব")).toBeVisible();
  await expect(page.getByText("গল্পের বইয়ের অডিও")).toHaveCount(0);
});

test("oversight shows totals and controls accounts", async ({ page }) => {
  await signIn(page, "admin");
  await expect(page.getByText("৪০%")).toBeVisible();
  await expect(page.getByText("কাউকে চেনা যেন না যায়", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: /^বন্ধ করুন.*সুরক্ষা কর্মকর্তা ২/ }).click();
  await expect(page.getByText("বন্ধ: safety2")).toBeVisible();
  await page.getByRole("button", { name: /^চালু করুন.*সুরক্ষা কর্মকর্তা ২/ }).click();
  await expect(page.getByText("চালু: safety2")).toBeVisible();
  await expect(page.getByRole("button", { name: /ডেমো পরিচালক/ })).toHaveCount(0);
});

test("each role sees only its own page, and phones fit", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/guide", "/resources"]) { await page.goto(path); await noSideScroll(page); }
  const homes = { worker: "/work", verifier: "/review", safety1: "/safety", family2: "/plan", admin: "/admin", "rehab-c": "/inbox" };
  for (const [who, home] of Object.entries(homes)) {
    await signIn(page, who);
    for (const other of [...Object.values(homes), "/report"]) {
      const mine = other === home || (who === "family2" && other === "/report");
      expect((await page.goto(other))!.status(), `${who} ${other}`).toBe(mine ? 200 : 404);
      if (mine) await noSideScroll(page);
    }
  }
});

test("visit details admit what is unknown, and fresh seats open a service", async ({ page }) => {
  const find = async (title: RegExp) => {
    await page.goto("/");
    await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
    await page.getByRole("link", { name: title }).click();
    await page.waitForURL(/services/);
  };
  await find(/সাধারণ ক্লাস/);
  await expect(page.getByText("মূল গেটে ধাপ নেই", { exact: false })).toBeVisible();
  await expect(page.getByText("জানা নেই, আগে জেনে নিন")).toHaveCount(1);
  await find(/চলাচলে সহায়তা/);
  const url = page.url();
  await expect(page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" })).toHaveCount(0);
  await signIn(page, "rehab-c");
  const card = page.getByRole("listitem").filter({ hasText: "চলাচলে সহায়তা" });
  await card.getByLabel("এখন অবস্থা").selectOption("open");
  await card.getByRole("button", { name: "আসন হালনাগাদ করুন" }).click();
  await expect(card.getByText("হালনাগাদ হয়েছে", { exact: false })).toBeVisible();
  await page.context().clearCookies();
  await page.goto(url);
  await expect(page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" })).toBeVisible();
});
