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

test("H3 two schools side by side, at two budgets, with the search kept", async ({ page }) => {
  await findSchool(page, "500");
  await page.getByRole("button", { name: /তুলনায় যোগ করুন.*সাধারণ ক্লাস/ }).click();
  await expect(page.getByText("আরও একটি বাছুন")).toBeVisible();
  // The choice survives a visit to another service page.
  await card(page, SCHOOL_B).getByRole("link", { name: /বিস্তারিত দেখুন/ }).click();
  await expect(page).toHaveURL(/\/services\//);
  await page.getByRole("button", { name: /তুলনায় যোগ করুন/ }).click();
  await page.getByRole("link", { name: "তুলনা করুন" }).click();
  const table = page.getByRole("table", { name: "বাছা সেবাগুলোর তুলনা" });
  await expect(table.getByRole("columnheader")).toHaveCount(2);
  await expect(table.getByText("এখন আবেদন")).toHaveCount(2);
  await expect(table.getByRole("row", { name: /^ব্রেইল/ })).toBeVisible();
  await page.getByLabel("যা আলাদা").check();
  await expect(table.getByRole("row", { name: /^ব্রেইল/ })).toHaveCount(0);
  await expect(table.getByRole("row", { name: /^খরচ/ })).toContainText("মাসে ৪৫০ টাকা");
  await expect(table.getByRole("link", { name: /^অনুরোধ করুন/ })).toHaveCount(2);

  await page.getByRole("link", { name: "খোঁজার ফলে ফিরুন" }).click();
  await expect(page.locator("#results")).toBeVisible();
  await expect(page.getByLabel("ছবি দিয়ে যোগাযোগ")).toBeChecked();
  await page.getByLabel("সর্বোচ্চ খরচ, টাকায়").fill("400");
  await page.getByRole("link", { name: "তুলনা করুন" }).click();
  await expect(table.getByText("প্রতি মাসে আরও ৫০ টাকা লাগবে")).toHaveCount(1);
  await expect(table.getByRole("link", { name: /^অনুরোধ করুন/ })).toHaveCount(1);

  await page.setViewportSize({ width: 360, height: 740 });
  await noSideScroll(page);
  await expect(page.getByRole("article")).toHaveCount(2);
  await page.getByRole("button", { name: /^সরিয়ে দিন/ }).first().click();
  await expect(page.getByText("তুলনার জন্য অন্তত দুটি সেবা লাগে")).toBeVisible();
});

test("H3 another kind of service is refused with a reason, and signing out clears the list", async ({ page }) => {
  await signIn(page, "family1");
  await findSchool(page, "500");
  await page.getByRole("button", { name: /তুলনায় যোগ করুন.*সাধারণ ক্লাস/ }).click();
  await page.getByRole("radio", { name: /আবার স্কুলে ফেরা/ }).check();
  await page.getByLabel("ছবি দিয়ে যোগাযোগ").uncheck();
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await page.getByRole("button", { name: /তুলনায় যোগ করুন.*নমনীয়/ }).click();
  await expect(page.getByText("একই ধরনের সেবা তুলনা করা যায়।", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "বের হোন" }).click();
  await expect(page.getByText("আপনি বের হয়ে গেছেন।")).toBeVisible();
  await expect(page.getByRole("region", { name: "তুলনার তালিকা" })).toHaveCount(0);
});

const mySpace = async (page: Page, who: string) => { await signIn(page, who); await page.goto("/cases"); };

test("H4 a guest confirms saving after sign-in, and one opening gives one message", async ({ page }) => {
  // A guest is sent to sign in, comes back and still has to press save.
  await page.goto("/");
  await page.getByRole("radio", { name: /থেরাপি/ }).check();
  await page.getByRole("button", { name: "সেবা খুঁজুন" }).click();
  await card(page, /চলাচলে সহায়তা/).getByRole("button", { name: /^সেবা সংরক্ষণ করুন/ }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByRole("button", { name: /মীনার পরিবার/ }).click();
  await page.getByRole("main").getByRole("button", { name: "প্রবেশ করুন" }).click();
  await expect(page.getByText("প্রবেশ হয়েছে, এখনো সংরক্ষণ হয়নি")).toBeVisible();
  await page.getByRole("button", { name: /^সেবা সংরক্ষণ করুন/ }).click();
  await expect(page.getByRole("button", { name: /^সংরক্ষণ থেকে সরান/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^আসন খালি হলে জানাবেন/ })).toBeVisible();

  const open = async (seat: string) => {
    await signIn(page, "rehab-c");
    const service = page.getByRole("listitem").filter({ hasText: "চলাচলে সহায়তা" }).filter({ has: page.getByRole("combobox") }).last();
    await service.getByRole("combobox").selectOption(seat);
    await service.getByRole("button").click();
    await expect(page.getByText("আসনের তথ্য আজকের তারিখে হালনাগাদ হয়েছে।")).toBeVisible();
  };
  await open("open"); await open("open");
  await mySpace(page, "family2");
  await expect(page.getByRole("heading", { name: "আসনের নতুন খবর, ১টি" })).toBeVisible();
  await expect(page.getByRole("link", { name: "আমার সহায়তা (১)" }).first()).toBeVisible();
  await page.getByRole("link", { name: /^অবস্থা দেখুন/ }).click();
  await expect(page.getByRole("link", { name: "এই সেবায় অনুরোধ করুন" })).toBeVisible();
  await page.goto("/cases");
  await page.getByRole("button", { name: /^দেখেছি/ }).click();
  await expect(page.getByRole("heading", { name: /আসনের নতুন খবর/ })).toHaveCount(0);

  // Saved without asking for news, so nothing arrives.
  await mySpace(page, "family1");
  await expect(page.getByRole("link", { name: "চলাচলে সহায়তা" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /আসনের নতুন খবর/ })).toHaveCount(0);
  await page.getByRole("button", { name: /^সরান.*চলাচলে সহায়তা/ }).click();
  await expect(page.getByText("এখনো কিছু সংরক্ষণ করেননি।", { exact: false })).toBeVisible();

  await open("waitlist"); await open("open");
  await mySpace(page, "family2");
  await expect(page.getByRole("heading", { name: "আসনের নতুন খবর, ১টি" })).toBeVisible();
  await page.getByRole("button", { name: /^আসনের খবর বন্ধ করুন/ }).click();
  await expect(page.getByText("আসন খুললে জানানো হবে")).toHaveCount(0);
  await open("waitlist");
});

test("H2 setup can wait, is kept with permission, fills the search and can be erased", async ({ page }) => {
  await mySpace(page, "family1");
  await page.getByRole("button", { name: "এখন নয়" }).click();
  await expect(page.getByRole("button", { name: "এখন নয়" })).toHaveCount(0);
  await page.getByRole("button", { name: "পছন্দ রাখুন" }).click();
  await page.getByLabel("শিশুর বয়সের পরিসর").selectOption("6-10");
  await page.getByLabel("এলাকা").selectOption("savar");
  await page.getByLabel("কী সাহায্য দরকার").selectOption("education");
  await page.getByLabel("ছবি দিয়ে যোগাযোগ").check();
  await page.getByLabel("সর্বোচ্চ খরচ, টাকায়").fill("500");
  await page.getByRole("button", { name: "পছন্দ রাখুন" }).click();
  await expect(page.getByText("রাখার অনুমতি দিতে ঘরে টিক দিন")).toBeVisible();
  await page.getByLabel(/রাখতে রাজি/).check();
  await page.getByRole("button", { name: "পছন্দ রাখুন" }).click();
  const ideas = page.getByRole("region", { name: "আপনার পছন্দের সঙ্গে মেলে" });
  await expect(ideas.getByRole("listitem").filter({ has: page.getByRole("heading") })).toHaveCount(2);
  await expect(ideas.getByText(/^বয়স ৬ থেকে ১২ বছর হতে হয়/)).toBeVisible();

  await page.goto("/");
  await expect(page.getByRole("radio", { name: /স্কুল ও শিক্ষা/ })).toBeChecked();
  await expect(page.getByLabel("শিশুর বয়স")).toHaveValue("");
  await page.getByLabel("সর্বোচ্চ খরচ, টাকায়").fill("300");
  await page.reload();
  await expect(page.getByLabel("সর্বোচ্চ খরচ, টাকায়")).toHaveValue("300");

  // The other family sees its own choices, never these.
  await signIn(page, "family2");
  await page.goto("/");
  await expect(page.getByRole("radio", { name: /শিক্ষার খরচে সাহায্য/ })).toBeChecked();
  await expect(page.getByLabel("সর্বোচ্চ খরচ, টাকায়")).toHaveValue("");

  await mySpace(page, "family1");
  await page.setViewportSize({ width: 360, height: 740 });
  await noSideScroll(page);
  await page.getByRole("button", { name: "পছন্দ মুছুন" }).click();
  await expect(page.getByRole("button", { name: "পছন্দ বদলান" })).toHaveCount(0);
  await expect(ideas).toHaveCount(0);
});

/** A stand-in for the browser's own speech recognition. No microphone or outside service is used. */
const fakeSpeech = (page: Page, plan: { text?: string; error?: string; silent?: boolean }) => page.addInitScript((p) => {
  const log: string[] = []; (window as unknown as { micLog: string[] }).micLog = log;
  class Fake {
    lang = ""; onstart?: () => void; onend?: () => void; onerror?: (e: unknown) => void; onresult?: (e: unknown) => void;
    start() { log.push(`start ${this.lang}`); setTimeout(() => p.error ? (this.onerror?.({ error: p.error }), this.onend?.()) : this.onstart?.(), 20); }
    stop() { log.push("stop"); if (!p.silent) this.onresult?.({ results: [[{ transcript: p.text }]] }); this.onend?.(); }
    abort() { log.push("abort"); }
  }
  Object.assign(window, { SpeechRecognition: Fake, webkitSpeechRecognition: Fake });
}, plan);
const micLog = (page: Page) => page.evaluate(() => (window as unknown as { micLog: string[] }).micLog);

test("H5 a spoken question waits for the person to read and send it", async ({ page }) => {
  await fakeSpeech(page, { text: "ছবি দিয়ে পড়ায় এমন স্কুল আছে" });
  const response = await page.goto("/guide");
  expect(response!.headers()["permissions-policy"]).toContain("microphone=(self)");
  await expect(page.getByText("নিয়মে চলা সহকারী, AI নয়")).toBeVisible();
  await page.getByRole("button", { name: "বলে প্রশ্ন করুন" }).click();
  await expect(page.getByText("বাইরের সার্ভারে পাঠাতে পারে", { exact: false })).toBeVisible();
  expect(await micLog(page)).toEqual([]);
  await page.getByRole("button", { name: "বুঝেছি, শুরু করুন" }).click();
  await page.getByRole("button", { name: "থামান" }).click();
  const box = page.getByLabel("আপনার প্রশ্ন");
  await expect(box).toHaveValue("ছবি দিয়ে পড়ায় এমন স্কুল আছে");
  await expect(box).toBeFocused();
  await expect(page.locator("#answer")).toHaveCount(0);
  expect((await micLog(page))[0]).toBe("start bn-BD");
  expect(await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }]))).not.toContain("পড়ায়");
  await page.getByRole("button", { name: "উত্তর খুঁজুন" }).click();
  await expect(page.getByText("উৎস: স্কুল খ", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "শুনুন" })).toBeVisible();

  // Cancelling keeps what was typed and turns the microphone off.
  await page.getByRole("button", { name: "বলে প্রশ্ন করুন" }).click();
  await page.getByRole("button", { name: "বুঝেছি, শুরু করুন" }).click();
  await page.getByRole("button", { name: "থামান" }).waitFor();
  await page.getByRole("button", { name: "বাতিল" }).click();
  await expect(box).toHaveValue("ছবি দিয়ে পড়ায় এমন স্কুল আছে");
  expect((await micLog(page)).at(-1)).toBe("abort");
});

test("H5 refusal, silence and an old browser all leave typing open", async ({ page, browser }) => {
  await fakeSpeech(page, { error: "not-allowed" });
  await page.goto("/guide");
  await page.getByRole("button", { name: "বলে প্রশ্ন করুন" }).click();
  await page.getByRole("button", { name: "বুঝেছি, শুরু করুন" }).click();
  await expect(page.getByText("মাইক্রোফোনের অনুমতি পাওয়া যায়নি।", { exact: false })).toBeVisible();
  await expect(page.getByRole("button", { name: "বলে প্রশ্ন করুন" })).toBeFocused();
  await page.getByLabel("আপনার প্রশ্ন").fill("চলাচলের থেরাপি কোথায়?");
  await page.getByRole("button", { name: "উত্তর খুঁজুন" }).click();
  await expect(page.locator("#answer")).toBeVisible();

  const quiet = await browser.newPage();
  await fakeSpeech(quiet, { silent: true });
  await quiet.goto("http://localhost:3100/guide");
  await quiet.getByRole("button", { name: "বলে প্রশ্ন করুন" }).click();
  await quiet.getByRole("button", { name: "বুঝেছি, শুরু করুন" }).click();
  await quiet.getByRole("button", { name: "থামান" }).click();
  await expect(quiet.getByText("কোনো কথা শোনা যায়নি।", { exact: false })).toBeVisible();
  await quiet.close();

  const old = await browser.newPage();
  await old.addInitScript(() => Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined }));
  await old.goto("http://localhost:3100/guide");
  await expect(old.getByText("এই ব্রাউজারে বলে প্রশ্ন করা যায় না।", { exact: false })).toBeVisible();
  await expect(old.getByLabel("আপনার প্রশ্ন")).toBeEditable();
  await old.close();
});

test("H6 the area chart is for the admin, by keyboard, and never sends a small group", async ({ page }) => {
  await signIn(page, "family1");
  expect((await page.goto("/admin"))!.status()).toBe(404);
  await signIn(page, "admin");
  const html = await (await page.goto("/admin"))!.text();
  expect(html).not.toMatch(/kind[^,]{0,8}materials/);
  const table = page.getByRole("table", { name: /সেবা শুরু নিশ্চিত হয়নি/ });
  await expect(table.getByRole("row", { name: /^সাভার/ }).getByRole("cell").first()).toContainText(/টি নিশ্চিত হয়নি.*%/);
  await expect(table.getByRole("row", { name: /^মিরপুর/ }).getByText("তথ্য অপর্যাপ্ত")).toHaveCount(6);
  await page.getByRole("region", { name: "এলাকা ও সেবার ছক" }).focus();
  await expect(page.getByRole("region", { name: "এলাকা ও সেবার ছক" })).toBeFocused();
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(table).toBeHidden();
  await expect(page.getByText("সব সেবায় তথ্য অপর্যাপ্ত").first()).toBeVisible();
  await noSideScroll(page);
});

test("all new pages fit a phone at the largest text size, in dark colours too", async ({ page }) => {
  await findSchool(page, "400");
  const aid = await page.getByRole("link", { name: /ফি সহায়তা খুঁজুন/ }).getAttribute("href");
  for (const b of [/তুলনায় যোগ করুন.*সাধারণ/, /তুলনায় যোগ করুন.*ছবি দিয়ে শেখার/]) await page.getByRole("button", { name: b }).click();
  await page.context().addCookies([["sd_text", "xl"], ["sd_theme", "dark"]].map(([name, value]) => ({ name: name!, value: value!, url: "http://localhost:3100" })));
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/", aid!, "/compare", "/guide", aid!.replace("/aid/", "/services/")]) { await page.goto(path); await page.waitForLoadState("networkidle"); await noSideScroll(page); }
  await mySpace(page, "family2"); await noSideScroll(page);
  await signIn(page, "admin"); await page.goto("/admin"); await noSideScroll(page);
});
