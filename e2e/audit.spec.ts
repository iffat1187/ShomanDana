import { expect, test } from "@playwright/test";
import { inDays, noSideScroll, signIn } from "./helpers";

test("E09 only a saved match completes the card check, including after reload", async ({ page }) => {
  await signIn(page, "candidate2");
  await page.getByRole("heading", { level: 3 }).getByRole("link", { name: /এসএসসি নির্বাচনী/ }).click();
  const card = page.locator("#card");
  await card.locator("summary").click();
  await card.getByLabel("কক্ষ").fill("৯৯");
  await card.getByLabel("পৌঁছানোর সময়").fill(inDays(7, "09:30"));
  const compare = card.getByRole("button", { name: "মিলিয়ে দেখুন" });
  await compare.click();
  await expect(card.getByText("মিলছে না")).toBeVisible();
  await expect(card.getByText(/বিজ্ঞপ্তিতে ১২, প্রবেশপত্রে ৯৯/)).toBeVisible();
  await expect(card.getByRole("heading", { name: /মেলানো\s*, বাকি/ })).toBeVisible();
  await expect(card.getByText("সব মিলিয়ে নিয়েছি")).toHaveCount(0);
  await page.reload();
  await expect(card.getByLabel("কক্ষ")).toHaveValue("৯৯");
  await card.getByLabel("কক্ষ").fill("১২");
  await compare.click();
  await expect(card.getByText("সব পত্রের তথ্য মিলেছে।")).toBeVisible();
  await page.reload();
  await expect(card.getByRole("heading", { name: /মেলানো\s*, শেষ/ })).toBeVisible();
});

test("S23 a bilingual scribe cannot bypass the school's language limit", async ({ page }) => {
  await page.goto("/scribes");
  await page.getByLabel("পরীক্ষার তারিখ").fill(inDays(10));
  await page.getByLabel("শিক্ষার্থীর শ্রেণি").selectOption("ssc");
  const language = page.getByLabel("পরীক্ষার ভাষা");
  const search = page.getByRole("button", { name: "খুঁজুন" });
  await search.click();
  const bilingual = page.getByRole("link", { name: /শ্রু-০২/ });
  await expect(bilingual).toBeVisible();
  const direct = await bilingual.getAttribute("href");
  await language.selectOption("en");
  await expect(bilingual).toHaveCount(0);
  await search.click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("ইংরেজি পরীক্ষার অনুরোধ নিচ্ছে না");
  await expect(language).toHaveValue("en");
  await expect(page.locator('a[href^="/apply/"]')).toHaveCount(0);
  await signIn(page, "family2");
  await page.goto(direct!);
  const writing = page.getByLabel("লেখার ভাষা");
  await expect(writing).toHaveValue("en");
  await expect(page.getByText(/এই স্কুল ইংরেজি পরীক্ষার/)).toBeVisible();
  const consent = page.getByLabel(/সম্মতি দিচ্ছি/);
  await expect(consent).toBeDisabled();
  await writing.selectOption("bn");
  await expect(consent).toBeEnabled();
});

test("S09 changing the budget clears results and the new limit survives details and login", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("radio", { name: /স্কুল ও শিক্ষা/ }).check();
  await page.getByLabel("শিশুর বয়স").fill("৮");
  await page.getByLabel("এলাকা").selectOption("savar");
  await page.getByLabel("ছবি দিয়ে যোগাযোগ").check();
  const budget = page.getByLabel("সর্বোচ্চ খরচ, টাকায়");
  const find = page.getByRole("button", { name: "সেবা খুঁজুন" });
  await budget.fill("৫০০");
  await find.click();
  const school = page.getByRole("link", { name: /^বিস্তারিত দেখুন.*ছবি দিয়ে শেখার ছোট ক্লাস/ });
  await expect(school).toBeVisible();
  const url = await school.getAttribute("href");
  await budget.fill("৪০০");
  await expect(page.locator("#results")).toHaveCount(0);
  await page.goto(url!);
  const gap = page.getByText(/বাজেটের চেয়ে ৫০ টাকা বেশি/);
  await expect(gap).toBeVisible();
  await expect(page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" })).toHaveCount(0);
  await page.getByRole("link", { name: "আবার খুঁজুন" }).click();
  await expect(budget).toHaveValue("৪০০");
  await find.click();
  await expect(gap).toBeVisible();
  await school.click();
  await expect(gap).toBeVisible();
  await page.goto(url!.replace("/services/", "/apply/"));
  await page.getByRole("button", { name: /মীনার পরিবার/ }).click();
  await page.getByRole("main").getByRole("button", { name: "প্রবেশ করুন" }).click();
  await expect(budget).toHaveValue("৪০০");
  await expect(gap).toBeVisible();
  const consent = page.getByLabel(/সম্মতি দিচ্ছি/);
  const send = page.getByRole("button", { name: "সম্মতি দিয়ে পাঠান" });
  await expect(consent).toBeDisabled();
  await budget.fill("450");
  await consent.check();
  await expect(send).toBeEnabled();
  await budget.fill("৪০০");
  await expect(consent).not.toBeChecked();
  await expect(send).toBeDisabled();
  await budget.fill("৫০০");
  await expect(send).toBeDisabled();
});

test("S09 a slow response cannot restore cards for old search answers", async ({ page }) => {
  await page.goto("/");
  const budget = page.getByLabel("সর্বোচ্চ খরচ, টাকায়");
  await budget.fill("৫০০");
  const find = page.getByRole("button", { name: "সেবা খুঁজুন" });
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/", async (route) => {
    if (route.request().method() === "POST") await gate;
    await route.continue();
  });
  const submitted = page.waitForRequest((r) => r.method() === "POST");
  await find.click();
  await submitted;
  try {
    await budget.fill("৪০০");
  } finally {
    release();
  }
  await expect(find).toBeEnabled();
  await expect(page.locator("#results")).toHaveCount(0);
  await expect(budget).toHaveValue("৪০০");
  await find.click();
  await expect(page.locator("#results")).toBeFocused();
  await page.getByLabel("ছবি দিয়ে যোগাযোগ").check();
  await expect(page.locator("#results")).toHaveCount(0);
});

test("S29 the communication example explains the expired evidence without recommending mobility", async ({ page }) => {
  await page.goto("/guide");
  await page.getByRole("button", { name: "যোগাযোগের থেরাপি কোথায়?" }).click();
  await expect(page.locator("#answer")).toHaveText("একজন মানুষের সঙ্গে কথা বলুন");
  await expect(page.getByText(/যোগাযোগে সহায়তা.*মেয়াদ শেষ/)).toBeVisible();
  await expect(page.getByText("চলাচলে সহায়তা")).toHaveCount(0);
  await page.getByLabel("আপনার প্রশ্ন").fill("চলাচলের থেরাপি কোথায়?");
  await page.getByRole("button", { name: "উত্তর খুঁজুন" }).click();
  await expect(page.getByRole("link", { name: "চলাচলে সহায়তা" })).toBeVisible();
});

test("E43 invalid costs and funds suppress estimates and saving, blanks never imply surplus", async ({ page }) => {
  await signIn(page, "candidate1");
  await page.goto("/journey");
  const fare = page.locator('[name="fare"]');
  const funds = page.locator('[name="funds"]');
  const save = page.getByRole("button", { name: "এই পথটি রাখুন" });
  await funds.fill("500");
  await fare.fill("-620");
  await expect(fare).toHaveAttribute("aria-invalid", "true");
  await expect(fare).toHaveAccessibleDescription(/পূর্ণসংখ্যা লিখুন/);
  await expect(page.getByText(/পূর্ণসংখ্যা লিখুন/)).toBeVisible();
  await expect(page.getByText(/খরচের পর|মোট খরচ|টাকা কম আছে/)).toHaveCount(0);
  await expect(save).toBeDisabled();
  await fare.fill("২২০");
  await expect(page.getByText(/এখনো লেখা হয়নি/)).toBeVisible();
  await expect(page.getByText("খরচ অন্তত ২২০ টাকা")).toBeVisible();
  await expect(page.getByText(/খরচের পর/)).toHaveCount(0);
  for (const key of ["helper", "food", "stay"]) await page.locator(`[name="${key}"]`).fill("০");
  await expect(page.getByText("খরচের পর ২৮০ টাকা থাকবে।")).toBeVisible();
  await funds.fill("abc");
  await expect(save).toBeDisabled();
  await expect(page.getByText(/খরচের পর/)).toHaveCount(0);
  await funds.fill("৫০০");
  await fare.fill("620");
  await expect(page.getByText("১২০ টাকা কম আছে")).toBeVisible();
  await expect(save).toBeEnabled();
});

test("E01 invalid fees keep the last valid filter, zero and blank have different meanings", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/exams");
  const fee = page.getByLabel("সর্বোচ্চ ফি, টাকায়");
  const exams = page.getByRole("heading", { level: 2 });
  await expect(exams).toHaveCount(4);
  await fee.fill("৩০০");
  await expect(exams).toHaveCount(2);
  await fee.fill("abc");
  await expect(fee).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("main").getByRole("alert")).toContainText("আগের সীমা ৩০০ টাকা");
  await expect(exams).toHaveCount(2);
  await noSideScroll(page);
  await fee.fill("20x");
  await expect(exams).toHaveCount(2);
  await fee.fill("০");
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await expect(exams).toHaveCount(1);
  await fee.fill("-1");
  await expect(exams).toHaveCount(1);
  await fee.fill("");
  await expect(exams).toHaveCount(4);
});
