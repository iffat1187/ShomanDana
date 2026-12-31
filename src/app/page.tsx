import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { cookies } from "next/headers";
import { HeroScene, KIND_SCENES, Stitch } from "@/components/art/scenes";
import { Finder } from "@/components/finder";
import { toBangla } from "@/domain/format";
import { currentActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { getPrefs, viewer } from "@/server/family";

const STEPS = [
  ["খুঁজুন", "বয়স, এলাকা আর দরকারি সুবিধা বলুন। কেন মিলল আর কী জানা নেই, দুটোই দেখবেন।"],
  ["সম্মতি দিন", "কোন তথ্য কার কাছে যাবে আগে দেখুন। এক সম্মতিতে তথ্য যায় একটি প্রতিষ্ঠানেই।"],
  ["উত্তর পান", "প্রতিষ্ঠান সময় দেয়, অথবা কারণসহ না বলে। না বললে একই অনুরোধে বিকল্প বেছে নিন।"],
  ["নিশ্চিত করুন", "সেবা সত্যিই শুরু হলে আপনি জানান। তার আগে কেউ একে সফল বলে গুনতে পারে না।"],
];

export default async function Home() {
  const lang = (await cookies()).get("sd_lang")?.value === "en" ? "en" : "bn";
  const actor = await currentActor(), db = await getDb();
  const prefs = actor?.role === "family" ? await getPrefs(db, actor) : null;
  return (
    <>
      <section className="relative isolate overflow-hidden bg-(--a-sky)">
        <HeroScene className="absolute bottom-0 -z-10 h-[37rem] max-md:left-[calc(50%-52.4rem)] max-md:w-[83.25rem] md:inset-0 md:h-full md:w-full" />
        <div className="wrap min-h-[37rem] pt-9 md:min-h-[38rem] md:pt-14">
          <h1 className="max-w-[15ch] !text-[clamp(2.2rem,1.4rem+3.6vw,4rem)] !leading-[1.22] !font-extrabold">না শুনলে খোঁজা যেন থেমে না যায়</h1>
          <p className="mt-3 max-w-[34rem] text-[1.1rem] font-medium"><strong>প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।</strong> স্কুল, থেরাপি, আবার পড়ায় ফেরা বা পরীক্ষার শ্রুতিলেখক। একটি প্রতিষ্ঠান না পারলে পরেরটি বেছে নিন, সেবা শুরু না হওয়া পর্যন্ত।</p>
          <p className="mt-5"><a href="#find" className="btn btn-main">খোঁজা শুরু করুন<ArrowDown aria-hidden className="size-5" /></a></p>
        </div>
      </section>
      <div id="find" className="wrap mt-10 scroll-mt-4"><Finder lang={lang} viewer={await viewer(db, actor)} prefs={prefs ? { kind: prefs.goal, area: prefs.area, needs: prefs.needs, budget: prefs.budget === null ? "" : toBangla(prefs.budget), period: prefs.period } : undefined} /></div>
      <p className="wrap mt-6"><Link href="/institutions" className="link">সব প্রতিষ্ঠান তালিকা ও মানচিত্রে দেখুন</Link></p>
      <Stitch className="mx-auto mt-16" />

      <section className="wrap mt-8" aria-labelledby="how">
        <h2 id="how">একটি অনুরোধ যেভাবে এগোয়</h2>
        <ol className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t-4 border-teal pt-3 last:border-amber">
              <h3><span className="text-teal">{"১২৩৪"[i]}.</span> {title}</h3><p className="mt-1 text-soft">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap mt-16">
        <div className="grid items-center overflow-hidden rounded-2xl bg-sand md:grid-cols-2">
          <div className="aspect-[400/215] h-full w-full"><KIND_SCENES.scribe /></div>
          <div className="p-6 md:p-9"><h2>পরীক্ষায় শ্রুতিলেখক লাগবে?</h2>
            <p className="mt-1.5">তারিখ আর শ্রেণি দিন। কে সেদিন ফাঁকা, কার শ্রেণি নিয়মে মেলে আর কে কেন পারবেন না, সব দেখা যাবে। অনুরোধ যায় স্কুলের মাধ্যমে, শ্রুতিলেখকের নাম বা ফোন প্রকাশ হয় না।</p>
            <Link href="/scribes" className="btn btn-main mt-4">শ্রুতিলেখক খুঁজুন<ArrowRight aria-hidden className="size-5" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
