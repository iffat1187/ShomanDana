import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { cookies } from "next/headers";
import { Finder } from "@/components/finder";
import { toBangla } from "@/domain/format";
import { currentActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { getPrefs, viewer } from "@/server/family";
import { Landscape } from "@/components/scenery";
import { Stage } from "@/components/stage";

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
      <section className="hero">
        <div className="wrap pt-6 max-[900px]:pb-7 min-[901px]:pt-[clamp(.8rem,4vh,3rem)]">
          <h1 className="max-w-[13ch] !text-[clamp(2.1rem,1.4rem+2.6vw,3.3rem)] !leading-[1.18]">না শুনলে খোঁজা যেন থেমে না যায়</h1>
          <p className="mt-3 max-w-[25em]"><strong>প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।</strong> স্কুল, থেরাপি, আবার পড়ায় ফেরা বা পরীক্ষার শ্রুতিলেখক। একটি প্রতিষ্ঠান না পারলে পরেরটি বেছে নিন, সেবা শুরু না হওয়া পর্যন্ত।</p>
          <p className="mt-4"><a href="#find" className="btn btn-main">খোঁজা শুরু করুন<ArrowDown aria-hidden className="size-5" /></a></p>
        </div>
        <Stage name="doors" controls label="একটি ইটের বিদ্যালয়ের খোলা দরজা। সাদা ছড়ি হাতে স্কুলের পোশাক পরা এক মেয়ে ও তার মা হলুদ পথ ধরে দরজার দিকে হেঁটে যাচ্ছে। হুইলচেয়ারে এক ছাত্র এগিয়ে আসছে। শিক্ষক ও এক বন্ধু হাত নেড়ে ডাকছে।" />
      </section>
      <div id="find" className="wrap mt-14 scroll-mt-4"><Finder lang={lang} viewer={await viewer(db, actor)} prefs={prefs ? { kind: prefs.goal, area: prefs.area, needs: prefs.needs, budget: prefs.budget === null ? "" : toBangla(prefs.budget), period: prefs.period } : undefined} /></div>
      <p className="wrap mt-6"><Link href="/institutions" className="link">সব প্রতিষ্ঠান তালিকা ও মানচিত্রে দেখুন</Link></p>

      <section className="mt-24 overflow-x-clip" aria-labelledby="how">
        <div className="wrap">
          <h2 id="how" className="!text-[clamp(1.75rem,1.4rem+1.5vw,2.35rem)]">একটি অনুরোধ যেভাবে এগোয়</h2>
          <ol className="way mt-11">
            {STEPS.map(([title, text], i) => <li key={title}><h3 className="!text-[1.4rem]">{"১২৩৪"[i]}. {title}</h3><p className="mt-1 text-soft">{text}</p></li>)}
          </ol>
        </div>
      </section>

      <section className="dusk mt-24">
        <Landscape place="exam" />
        <div className="wrap grid items-center gap-x-12 min-[901px]:grid-cols-[1.25fr_1fr]">
          <div className="self-end max-[900px]:order-last [&_.stage]:h-[clamp(13.5rem,41vw,33rem)]"><Stage name="desk" label="পরীক্ষার টেবিলে এক ছাত্রী মুখে উত্তর বলছে, পাশে এক ছাত্র শ্রুতিলেখক তা লিখে দিচ্ছে।" /></div>
          <div className="py-10"><h2 className="!text-[clamp(1.75rem,1.4rem+1.5vw,2.35rem)]">পরীক্ষায় শ্রুতিলেখক লাগবে?</h2>
            <p className="mt-2">তারিখ আর শ্রেণি দিন। কে সেদিন ফাঁকা, কার শ্রেণি নিয়মে মেলে আর কে কেন পারবেন না, সব দেখা যাবে। অনুরোধ যায় স্কুলের মাধ্যমে, শ্রুতিলেখকের নাম বা ফোন প্রকাশ হয় না।</p>
            <Link href="/scribes" className="btn btn-main mt-5">শ্রুতিলেখক খুঁজুন<ArrowRight aria-hidden className="size-5" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
