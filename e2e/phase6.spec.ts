import { expect, test } from "@playwright/test";
import { inDays, noSideScroll, signIn } from "./helpers";

test("the centre sees missing help first, checks identity, and arrival reaches the right people", async ({ page }) => {
  test.setTimeout(60_000);
  await signIn(page, "candidate3");
  await page.getByRole("link", { name: "এসএসসি মডেল টেস্ট (নমুনা)" }).click();
  await page.getByRole("link", { name: "কেন্দ্র ও পরীক্ষার দিন" }).click();
  await expect(page.getByRole("region", { name: /প্রস্তুতি/ }).getByText("প্রস্তুত", { exact: true })).toBeVisible();
  await page.goto("/updates");
  await page.getByLabel("অভিভাবক").check();
  await page.getByRole("button", { name: "পছন্দ রাখুন" }).click();
  await expect(page.getByText("আপনার পছন্দ রাখা হয়েছে", { exact: false })).toBeVisible();
  for (const again of [false, true]) {
    await page.goto("/help?kind=absent");
    await page.getByRole("button", { name: "সাহায্য চাই" }).click();
    await expect(page.getByText(again ? "আগেই খোলা আছে" : "একজন কর্মকর্তার কাছে গেছে", { exact: false })).toBeVisible();
  }
  await expect(page.getByRole("article")).toHaveCount(1);

  await signIn(page, "centre-n");
  const first = page.getByRole("article").first();
  await expect(first.getByText("সাহায্য চেয়েছেন")).toBeVisible();
  await expect(page.getByText("নাদিয়া")).toHaveCount(0);
  await first.getByRole("button", { name: /হাজিরা নিন.*পরীক্ষার্থী/ }).click();
  await expect(first.getByText("আগে কাগজের সঙ্গে মানুষটিকে মিলিয়ে নিন")).toBeVisible();
  for (const who of [/পরীক্ষার্থী/, /শ্রু-০৫/]) {
    const row = first.getByRole("listitem").filter({ hasText: who }).filter({ has: page.getByRole("button") });
    await row.getByRole("checkbox").check();
    await row.getByRole("button", { name: /হাজিরা নিন/ }).click();
    await expect(row.getByText(/-এ পৌঁছেছেন/)).toBeVisible();
  }
  await expect(first.getByText("সাহায্য চেয়েছেন")).toBeVisible();
  await signIn(page, "centre-s");
  await expect(page.getByText("আজ এই কেন্দ্রে কোনো পরীক্ষা নেই")).toBeVisible();

  await signIn(page, "candidate3");
  await page.goto("/updates");
  await expect(page.getByText(/নমুনা বার্তা, অভিভাবকের/).first()).toBeVisible();
  const before = await page.getByRole("button", { name: /^দেখেছি/ }).count();
  await page.getByRole("button", { name: /^দেখেছি/ }).first().click();
  await expect(page.getByRole("button", { name: /^দেখেছি/ })).toHaveCount(before - 1);
});

test("the office answers help, sends the centre note, and sees shortages", async ({ page }) => {
  await signIn(page, "candidate3");
  await page.goto("/help?kind=route");
  await page.getByRole("button", { name: "সাহায্য চাই" }).click();
  await expect(page.getByText("একজন কর্মকর্তার কাছে গেছে", { exact: false })).toBeVisible();
  await signIn(page, "officer1");
  await page.goto("/office/review?tab=help");
  const ask = page.getByRole("article").filter({ hasText: "কেন্দ্র বা পথ" });
  await ask.getByLabel("উত্তর ও কী করা হচ্ছে").fill("মূল গেটে একজন থাকবেন");
  await ask.getByRole("button", { name: "উত্তর পাঠান" }).click();
  await expect(ask.getByText("উত্তর গেছে")).toBeVisible();
  await page.goto("/office/review?tab=week");
  await expect(page.getByText("কেন্দ্রকে লিখিত নোটিশ পাঠানো হয়নি").first()).toBeVisible();
  const send = page.getByRole("button", { name: /কেন্দ্রকে নোটিশ দিন/ }), n = await send.count();
  await send.first().click();
  await expect(send).toHaveCount(n - 1);
  await page.goto("/office/review?tab=gap");
  // Seven asked, four approved, three attended. Earlier tests may add a merged line of small shifts.
  await expect(page.getByRole("row", { name: /সকাল বাংলা ৭ ৪ ৩ ৩/ })).toBeVisible();
});

test("a result stays private, and marks and support go two different ways", async ({ page }) => {
  await signIn(page, "candidate1");
  await page.goto("/results");
  await expect(page.getByText("নিজের দেওয়া তথ্য, যাচাই করা নয়")).toBeVisible();
  await page.getByLabel("ফল", { exact: true }).selectOption("passed");
  await page.getByRole("button", { name: "শুধু আমার জন্য রাখুন" }).click();
  await expect(page.getByText("শুধু আপনার জন্য রাখা হয়েছে।")).toBeVisible();
  await page.getByRole("button", { name: "পরের ধাপে মনে করিয়ে দিন" }).click();
  await expect(page.getByText("পরের ধাপে রাখা হয়েছে।")).toBeVisible();
  await page.getByRole("link", { name: "অভিযোগ জানান" }).click();
  await expect(page.getByLabel("পরীক্ষায় সহায়তা পাইনি, অভিযোগ")).toBeChecked();
  await page.getByRole("button", { name: "সাহায্য চাই" }).click();
  await expect(page.getByRole("article").getByText("পরীক্ষা কর্মকর্তা ২")).toBeVisible();
  await page.goto("/next");
  await page.getByLabel("কী ধরনের").selectOption("interview");
  await page.getByLabel("কী করবেন").fill("কলেজে সাক্ষাৎকার");
  await page.getByLabel("কবে").fill(inDays(12));
  await page.getByRole("button", { name: "মনে রাখুন" }).click();
  await expect(page.getByRole("heading", { name: "কলেজে সাক্ষাৎকার" })).toBeVisible();
  await expect(page.getByText("৩০ মিনিট")).toBeVisible();
});

test("a pasted routine is only a draft until it is checked, and the rehearsal explains choices", async ({ page }) => {
  await signIn(page, "candidate1");
  await page.goto("/settings");
  await page.getByLabel(/রুটিনের লেখা এখানে দিন/).fill("ভূগোল, ১২/০২/২০২৭, সকাল ১০টা থেকে ১টা, উত্তর কেন্দ্র");
  await page.getByRole("button", { name: "খসড়া তৈরি করুন" }).click();
  await expect(page.getByLabel("শেষ", { exact: true })).toHaveValue("2027-02-12T13:00");
  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "ভূগোল" })).toHaveCount(0);
  await page.goto("/settings");
  await page.getByLabel(/রুটিনের লেখা এখানে দিন/).fill("ভূগোল, ১২/০২/২০২৭, সকাল ১০টা থেকে ১টা, উত্তর কেন্দ্র");
  await page.getByRole("button", { name: "খসড়া তৈরি করুন" }).click();
  await page.getByRole("button", { name: "মিলিয়েছি, সময়সূচিতে রাখুন" }).click();
  await expect(page.getByText("সময়সূচিতে রাখা হয়েছে।")).toBeVisible();
  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "ভূগোল" })).toBeVisible();

  await signIn(page, "candidate3");
  await page.goto(`${await page.getByRole("link", { name: "এসএসসি মডেল টেস্ট (নমুনা)" }).getAttribute("href")}/day`);
  await page.getByRole("button", { name: "মহড়া শুরু করুন" }).click();
  await page.getByLabel("ফিরে যাব").check();
  await expect(page.getByText("আরেকটি উপায় ভালো")).toBeVisible();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "পরের ধাপ" }).click();
  await expect(page.getByRole("heading", { name: "মহড়া শেষ" })).toBeFocused();
});

test("exam-day pages fit a small phone and stay behind the right account", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const pages: Record<string, string[]> = { candidate1: ["/updates", "/help", "/results", "/next", "/settings"], "centre-n": ["/centre", "/updates"], officer1: ["week", "help", "gap"].map((t) => `/office/review?tab=${t}`), scribe2: ["/scribe/profile"] };
  for (const [who, paths] of Object.entries(pages)) { await signIn(page, who); for (const p of paths) { await page.goto(p); await noSideScroll(page); } }
  await expect(page.getByText("১টি পরীক্ষায় উপস্থিত", { exact: false })).toBeVisible();
  for (const p of ["/centre", "/help", "/results", "/next"]) expect((await page.goto(p))!.status()).toBe(404);
});
