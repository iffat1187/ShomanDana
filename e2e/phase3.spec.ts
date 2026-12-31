import { expect, test } from "@playwright/test";
import { noSideScroll, signIn } from "./helpers";

test("a visitor shortlists an exam and finds what the notice does not say", async ({ page }) => {
  await page.goto("/exams");
  await expect(page.getByText("আবেদন বন্ধ", { exact: false })).toBeVisible();
  await page.getByLabel("এলাকা").selectOption("dhamrai");
  await expect(page.getByText("১টি পরীক্ষা", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /তালিকায় রাখুন/ }).click();
  await page.reload();
  await page.getByLabel(/শুধু আমার তালিকা/).check();
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);
  await page.getByRole("link", { name: /অষ্টম শ্রেণির বৃত্তি/ }).click();
  await page.waitForURL(/exams\/./);
  await page.getByLabel("বয়স").fill("১৪");
  await page.getByLabel("শ্রেণি", { exact: true }).selectOption("8");
  await page.getByLabel("উপস্থিতি, শতাংশে").fill("৯৫");
  await page.getByRole("button", { name: "শর্ত মিলিয়ে দেখুন" }).click();
  await expect(page.getByText("অফিসকে জিজ্ঞাসা করতে হবে")).toBeVisible();
});

test("T18 a visitor sees five minutes left and 120 taka missing", async ({ page }) => {
  await page.goto("/journey");
  await expect(page.getByText("হাতে ৫ মিনিট থাকে")).toBeVisible();
  for (const [label, v] of [["নিজের যাওয়া-আসা", "২২০"], ["সঙ্গীর যাওয়া-আসা", "২২০"], ["খাবার", "180"], ["থাকা", "0"], ["হাতে আছে", "৫০০"]] as const) await page.getByLabel(label, { exact: true }).fill(v);
  await expect(page.getByText("১২০ টাকা কম আছে")).toBeVisible();
  await expect(page.getByText("গেটের পাশের মেস", { exact: false })).toHaveCount(0);
  await page.getByLabel("পথে, মিনিট").fill("৯০");
  await expect(page.getByText("২৫ মিনিট কম পড়ছে")).toBeVisible();
});

test("an office correction reaches the candidate's timetable and next journey", async ({ page }) => {
  await signIn(page, "candidate1");
  await expect(page.getByText("এখন এটি করুন")).toBeVisible();
  await page.goto("/calendar");
  await page.getByRole("link", { name: "যাতায়াতের হিসাব দিন" }).click();
  await page.getByLabel("পথের নাম").fill("স্কুলের ভ্যান");
  await page.getByRole("button", { name: "এই পথটি রাখুন" }).click();
  await expect(page.getByText("এটি নিয়েছি")).toBeVisible();
  await page.goto("/calendar");
  await expect(page.getByText("হাতে ৫ মিনিট থাকবে")).toBeVisible();

  await signIn(page, "officer1");
  await page.getByRole("link", { name: "বিজ্ঞপ্তি ও সংশোধন" }).click();
  const row = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "বাংলা", exact: true }) });
  await row.getByText(/সংশোধন দিন/).click();
  await row.getByLabel("কক্ষ").fill("১৫");
  const end = row.getByLabel("শেষ");
  await end.fill((await end.inputValue()).replace("11:00", "11:10"));
  await row.getByLabel("উৎস বা সংশোধনীর নম্বর").fill("নমুনা সংশোধনী ১৯");
  await row.getByRole("button", { name: "নতুন সংস্করণ প্রকাশ করুন" }).click();
  await expect(row.getByText("সংস্করণ ২", { exact: true })).toBeVisible();
  await expect(row.getByRole("row", { name: /কক্ষ ১২ ১৫/ })).toBeVisible();

  await signIn(page, "candidate1");
  await page.goto("/calendar");
  await expect(page.getByText("বিজ্ঞপ্তি বদলেছে")).toBeVisible();
  await expect(page.getByText("৫ মিনিট কম পড়ছে")).toBeVisible();
  await page.getByRole("button", { name: "দেখেছি" }).click();
  await expect(page.getByText("বিজ্ঞপ্তি বদলেছে")).toHaveCount(0);
  await page.goto("/calendar/print");
  await expect(page.getByText("পরীক্ষার আগের দিন আবার মিলিয়ে নিন")).toBeVisible();
  await expect(page.getByText("অভ্যর্থনা ডেস্ক").first()).toBeVisible();
});

test("documents, fee and submission stay separate until the office decides", async ({ page }) => {
  await signIn(page, "candidate1");
  await page.getByRole("link", { name: "এসএসসি নির্বাচনী পরীক্ষা (নমুনা)", exact: true }).click();
  await page.waitForURL(/entries/);
  const url = page.url();
  await page.getByRole("button", { name: "ফি দিয়েছি" }).click();
  await expect(page.getByText("ফি দিলেই আবেদন জমা হয় না", { exact: false })).toBeVisible();
  await expect(page.getByText("খসড়া", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "আবেদন জমা দিন" }).click();
  await expect(page.getByText("আগে এই কাগজগুলো ঠিক করুন", { exact: false })).toBeVisible();
  for (const b of await page.getByRole("radio", { name: "আছে" }).all()) await b.check();
  await page.getByRole("button", { name: "তালিকা রাখুন" }).click();
  await expect(page.getByText("যা করবেন", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "আবেদন জমা দিন" }).click();
  await expect(page.getByText("আবেদন পরীক্ষা অফিসে আছে", { exact: false })).toBeVisible();

  await signIn(page, "candidate2");
  expect((await page.goto(url))!.status()).toBe(404);
  await signIn(page, "officer2");
  await expect(page.getByText("কোনো সিদ্ধান্ত বাকি নেই")).toBeVisible();
  await signIn(page, "officer1");
  await page.getByLabel("আবেদন", { exact: true }).selectOption("accepted");
  await page.getByLabel("পরীক্ষার্থীকে যা জানাবেন").fill("সব ঠিক আছে");
  await page.getByRole("button", { name: "আবেদনের সিদ্ধান্ত রাখুন" }).click();
  await expect(page.getByText("জমা পড়েছে")).toHaveCount(0);
  await signIn(page, "candidate1");
  await page.goto(url);
  await expect(page.getByText("সব ঠিক আছে")).toBeVisible();
  await page.goto(`${url}/support`);
  await expect(page.getByText("উত্তর বাকি")).toHaveCount(1);
});

test("exam pages fit a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/exams", "/journey"]) { await page.goto(path); await noSideScroll(page); }
  await signIn(page, "candidate1");
  const entry = await page.getByRole("link", { name: "এসএসসি নির্বাচনী পরীক্ষা (নমুনা)", exact: true }).getAttribute("href");
  for (const path of ["/exam-home", entry!, `${entry}/support`, `${entry}/day`, "/calendar", "/calendar/print", "/journey"]) { await page.goto(path); await noSideScroll(page); }
  await signIn(page, "officer1");
  await noSideScroll(page);
});
