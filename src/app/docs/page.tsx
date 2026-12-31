import type { Metadata } from "next";
import Link from "next/link";
import { Beside, Badge, PageHead, type Tone } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/domain/demo";
import { readFeatures } from "@/server/tracker";

export const metadata: Metadata = { title: "ব্যবহার ও পরীক্ষা" };

const WALK: [string, string][] = [
  ["family1", "প্রথম পেজে “স্কুল ও শিক্ষা”, বয়স ৮, সাভার, “ছবি দিয়ে যোগাযোগ”, মাসে ৫০০ টাকা দিয়ে খুঁজুন। প্রথম ফল থেকে স্কুল ক-এ সম্মতি দিয়ে অনুরোধ পাঠান।"],
  ["school-a", "অনুরোধটি খুলে কারণ “আসন পূর্ণ” দিয়ে উত্তর দিন। এখানে শিশুর নাম, সঠিক বয়স বা বাজেট দেখা যাবে না।"],
  ["family1", "“আমার সহায়তা” খুলুন। একই অনুরোধে স্কুল খ বেছে নতুন করে সম্মতি দিন।"],
  ["school-b", "সাক্ষাতের একটি সময় দিন।"],
  ["family1", "“সেবা শুরু হয়েছে” চাপুন। এই ধাপের আগে অনুরোধটি সফল হিসেবে গোনা হয় না।"],
];

const MORE: [string, string][] = [
  ["family2", "“পরিকল্পনা” খুলুন। স্কুল ও থেরাপির আলাদা কাজ আর খরচ আছে। নিশ্চিত না হওয়া সহায়তা মোট থেকে বাদ যায় না, অজানা দাম আলাদা লেখা থাকে।"],
  ["family1", "নিজের একটি অনুরোধ খুলে “সাহায্য নিন” থেকে সমাজকর্মীকে অনুমতি দিন। worker দিয়ে ঢুকলে অনুরোধটি দেখা যাবে। অনুমতি বন্ধ করলে আর যাবে না।"],
  ["verifier", "খরচের অভিযোগটির সিদ্ধান্ত দিন। সেবার পেজের দাম বদলাবে না, শুধু সতর্কতা আসবে। স্কুল ক-এর সঙ্গে সম্পর্ক থাকায় সেটির সিদ্ধান্ত বন্ধ।"],
  ["safety1", "নিজের কাছে আসা অভিযোগে পদক্ষেপ লিখুন। safety2 দিয়ে ঢুকলে সেটি দেখা যাবে না।"],
  ["rehab-c", "“চলাচলে সহায়তা”-র আসন খুলে দিন। খোঁজার ফলে সেটি সঙ্গে সঙ্গে “এখন আবেদন” হবে।"],
  ["candidate1", "“আমার পরীক্ষা”-য় সবচেয়ে আগের কাজটি দেখুন। সময়সূচিতে বাংলা ও ইংরেজির মাঝে ৯০ মিনিট আছে। যাতায়াতে ৬০, ১৫ ও ১০ মিনিট দিলে ৫ মিনিট থাকে। খরচ ৬২০ আর হাতে ৫০০ দিলে ১২০ টাকা কম দেখায়।"],
  ["officer1", "একটি সুবিধার সিদ্ধান্ত দিন, অন্যগুলো বদলাবে না। তারপর বাংলার কক্ষ ১৫ করে সংশোধন দিন। candidate1-এর সময়সূচিতে পুরোনো ও নতুন কক্ষ দুটোই দেখা যাবে। officer2 এই আবেদন দেখে না।"],
  ["scribe2", "আগে candidate1 দিয়ে সুবিধার পেজে শ্রু-০২-কে প্রধান আর শ্রু-০৫-কে বিকল্প চান। officer1 দিয়ে “শ্রুতিলেখক” অংশ থেকে আমন্ত্রণ পাঠান। scribe2 রাজি হলেও অফিসের সিদ্ধান্ত ছাড়া অনুমোদন হয় না। একটি দায়িত্ব ছাড়লে অন্যগুলো থাকে।"],
  ["scribe1", "“আমার সময়”-এ ১১:২০-এর কাজটি দেখুন। বাংলা পরীক্ষা বাড়তি সময়সহ ১১:৩০-এ শেষ, তাই অফিস এঁকে আমন্ত্রণ পাঠাতে পারে না। অফিস শুধু “ব্যস্ত” দেখে, কারণ দেখে না।"],
  ["candidate2", "নির্ভুল দেখতে: “সুবিধা” পেজ থেকে “তথ্য মিলিয়ে নিন” খুলে শুরুর সময় ইচ্ছে করে দুপুর ২:০০ লিখুন। scribe3 দিয়েও “আমন্ত্রণ” পেজ থেকে একই ভুল করুন। দুজন এক হলেও অফিসের সকাল ১০:০০-এর সঙ্গে মেলে না, তাই শুধু সময়টি আবার খোলে।"],
  ["candidate3", "আজকের পরীক্ষা। “কেন্দ্র ও পরীক্ষার দিন”-এ প্রস্তুতির অবস্থা ও মহড়া দেখুন। “আপডেট”-এ অভিভাবককে জানানোর অনুমতি দিন, তারপর “সাহায্য” থেকে “সহায়তা কেন্দ্রে আসেনি” দুবার পাঠান। অনুরোধ একটিই থাকে।"],
  ["centre-n", "যাঁর সহায়তা আসেনি তিনি তালিকার প্রথমে। কাগজ মিলিয়ে হাজিরা নিন। candidate3 তখন নমুনা বার্তা দেখেন। centre-s দিয়ে ঢুকলে এই তালিকা দেখা যায় না।"],
  ["admin", "সেবার ঘাটতি, ৩০ দিনের হার ও অ্যাকাউন্ট দেখুন। পাঁচটির কম অনুরোধের দল দেখানো হয় না।"],
];

const NEW: [string, string, string][] = [
  ["ফি সহায়তা খুঁজুন", "অতিথি", "স্কুল, বয়স ৮, সাভার, ছবি দিয়ে যোগাযোগ, মাসে ৪০০ টাকা দিন। স্কুল খ-তে “প্রতি মাসে আরও ৫০ টাকা লাগবে” দেখা যাবে। সেখান থেকে “আমি শুধু ফি সম্পর্কে জানতে চাই” বাছলে একটি বিনা মূল্যের খোঁজ মেলে। “আগের স্কুলে ফিরুন” চাপলে আগের ফল ফেরে।"],
  ["তুলনা করুন", "অতিথি", "দুটি স্কুলে “তুলনায় যোগ করুন” চেপে নিচের “তুলনা করুন” খুলুন। “যা আলাদা” বাছলে শুধু পার্থক্য থাকে।"],
  ["আমার সহায়তা", "family2", "সংরক্ষিত সেবা, আসনের খবর আর পছন্দের সঙ্গে মেলা সেবা এক পেজে। family1-এ এখনো কোনো পছন্দ রাখা নেই, তাই “এখন নয়” দেখা যায়।"],
  ["আসন খালির খবর", "rehab-c", "“চলাচলে সহায়তা”-র আসন “আসন আছে” করুন। family2 একটি খবর পাবে, family1 পাবে না। আবার “আসন আছে” চাপলে নতুন খবর যাবে না। বন্ধ করে আবার খুললে যাবে।"],
  ["বলে প্রশ্ন করুন", "অতিথি", "“প্রশ্ন করুন” পেজে মাইক্রোফোনের নোটিশ পড়ে শুরু করুন। লেখা ঠিক করে নিজে “উত্তর খুঁজুন” চাপুন। ব্রাউজারে সুবিধাটি না থাকলে লিখে প্রশ্ন করা যায়।"],
  ["সহায়তার ঘাটতি", "admin", "এলাকা ও সেবার ছকে শতকরা হার আর মাত্রা দেখুন। পাঁচটির কম হলে “তথ্য অপর্যাপ্ত” লেখা থাকে।"],
];

const STATUS: Record<string, [Tone, string]> = {
  working: ["good", "চলছে"], simulated: ["warn", "অনুকরণ"], "in progress": ["warn", "আংশিক"], planned: ["plain", "পরিকল্পনায়"], blocked: ["bad", "আটকে আছে"],
};

export default async function Docs() {
  const features = await readFeatures();
  const count = (s: string) => features.filter((f) => f.status === s).length;
  const bn = (n: number) => n.toLocaleString("bn-BD");
  const groups = [...new Set(features.map((f) => f.group))];
  return (
    <div className="wrap py-9">
      <PageHead who="school" title="যেভাবে পরীক্ষা করবেন">অ্যাকাউন্ট, ধাপে ধাপে পরীক্ষা, কোন ফিচার চলছে আর কী কী সীমা আছে।</PageHead>
      <Beside who="therapy">
      <nav aria-label="এই পেজে" className="mb-9 flex flex-wrap gap-x-6 gap-y-2">
        {[["en", "In English"], ["setup", "Setup"], ["simulated", "Simulated"], ["disclosure", "Third-party and AI"], ["accounts", "অ্যাকাউন্ট"], ["walk", "৫ ধাপের পরীক্ষা"], ["scribe", "শ্রুতিলেখক"], ["more", "অন্য ভূমিকা"], ["new", "নতুন ছয়টি"], ["features", "সব ফিচার"], ["limits", "সীমা"], ["made", "যা দিয়ে তৈরি"]].map(([id, t]) => <a key={id} href={`#${id}`} className="link">{t}</a>)}
      </nav>
      <div className="grid gap-12">
        <section id="en" lang="en" className="card grid gap-3"><h2>In English</h2>
          <p>Shoman Dana (“equal wings”) helps families of underserved children in Bangladesh find a school, therapy, a way back to learning, or an exam scribe. A family sends a request with consent to one institution at a time. If that institution says no, the same request moves on to another with fresh consent. Only the family can confirm that help really started.</p>
          <p><strong>The problem:</strong> a list of schools ends at a phone number. When a family of a disabled, poor or out-of-school child hears “no”, it has to start again and explain everything again. A blind student can also lose an exam because an eligible scribe was not arranged in time.</p>
          <p><strong>Who it is for:</strong> these families, exam candidates, scribes, social workers, schools, support centres and exam offices.</p>
          <p>It addresses SDG 10, target 10.2: inclusion for all, whatever a person’s age, disability or economic status. Everyone in it is fictional and nothing is sent to a real institution. Only the <a className="link" href="/map">map page</a> shows real institutions, from public sources. They are not partners.</p>
          <p><strong>What is new:</strong> the case continues after the search. A refusal opens the next option without retyping, each institution needs its own consent, the first school cannot see the next one, and only the family can mark success. In exams, candidate and scribe answer separately and both are compared with the office notice, so a mistake they share is still caught.</p>
          <p><strong>Intended impact:</strong> fewer dead ends for families, scribe problems found before exam day, and a view of where help is asked for but not confirmed. This is a demo and has not been used by real families yet.</p>
          <p>To test it, use the accounts below with the password <code>{DEMO_PASSWORD}</code> and follow the five steps. Each step names the account to use.</p>
        </section>
        <section id="setup" lang="en" className="grid gap-3"><h2>System setup</h2>
          <p>Live site: <a className="link" href="https://shomandana.vercel.app">shomandana.vercel.app</a>. Source code: <a className="link" href="https://github.com/iffat1187/ShomanDana">github.com/iffat1187/ShomanDana</a>. The version now running is at <a className="link" href="/api/health">/api/health</a>.</p>
          <p>To run it on your computer you need Node.js 22 or newer. No database and no <code>.env</code> file are needed.</p>
          <pre className="card overflow-x-auto" tabIndex={0}><code>{`git clone https://github.com/iffat1187/ShomanDana.git
cd ShomanDana
npm install
npm run dev`}</code></pre>
          <p>Open <code>http://localhost:3000</code>. Fictional sample data is added on the first start.</p>
          <ul className="grid list-disc gap-2 ps-5">
            <li><code>npm test</code> runs the rule, permission and database tests.</li>
            <li><code>npx playwright install chromium</code> once, then <code>npm run build</code> and <code>npm run e2e</code>, runs the main journeys in a real browser.</li>
            <li><code>npm run db:reset</code> puts the sample data back to the start. Stop the app first.</li>
          </ul>
        </section>
        <section id="simulated" lang="en" className="grid gap-3"><h2>What is simulated</h2>
          <ul className="grid list-disc gap-2 ps-5">
            <li>Apart from the 20 places on the <a className="link" href="/map">map page</a>, all institutions, map positions, prices, seats, scribes, exams, exam offices and people are made-up sample data.</li>
            <li>Requests, exam applications and approvals stay inside this demo. No school, exam board or office receives them.</li>
            <li>The arrival notice to a guardian is a sample shown inside the app. No SMS or email is sent.</li>
            <li>The question page follows written rules. It is not an AI model.</li>
            <li>Verification of institutions uses sample documents.</li>
          </ul>
        </section>
        <section id="disclosure" lang="en" className="grid gap-3"><h2>Third-party work and AI</h2>
          <div className="card overflow-x-auto" role="region" aria-label="Third-party work" tabIndex={0}><table className="table"><thead><tr><th scope="col">Used for</th><th scope="col">What</th></tr></thead><tbody>
            <tr><td>App</td><td>Next.js 16, React 19, TypeScript 6, Tailwind CSS 4, Leaflet 1.9, Lucide icons, server-only</td></tr>
            <tr><td>3D scenes</td><td>three.js (MIT) and people from Microsoft Rocketbox (MIT)</td></tr>
            <tr><td>Building pictures</td><td>Made for this project in Blender. Skies from Poly Haven (CC0). Brick, wood and grass pictures from the three.js samples. Trees from Babylon.js (CC BY 4.0).</td></tr>
            <tr><td>Database</td><td>PostgreSQL, node-postgres, PGlite for local use</td></tr>
            <tr><td>Fonts</td><td>Baloo Da 2, Hind Siliguri (OFL), installed through Fontsource</td></tr>
            <tr><td>Tests and tools</td><td>Vitest, Playwright, ESLint, tsx</td></tr>
            <tr><td>Outside services</td><td>Vercel hosting, Neon database, Google sign-in (optional), OpenStreetMap map pictures, the browser’s own speech service</td></tr>
            <tr><td>Outside information</td><td>Scribe class limits from Schedule 1 of the 2025 scribe policy of Bangladesh. The 20 real places on the map page use positions from Mapcarta (OpenStreetMap data) and the DGHS facility registry. Each place links to its sources.</td></tr>
          </tbody></table></div>
          <p><strong>What the team did:</strong> chose the problem and the people to help, wrote the product plan and the feature list, set the privacy and consent rules, decided the order of work, and reviewed and approved each release.</p>
          <p><strong>What AI tools did:</strong> OpenAI Codex helped organize the planning documents. Claude by Anthropic, working from the team’s plan and instructions, wrote most of the application code and the automated tests, and helped with research and documentation.</p>
          <p>The app itself sends no data to an AI model.</p>
        </section>
        <section id="accounts" className="grid gap-3"><h2>পরীক্ষার অ্যাকাউন্ট</h2>
          <p>সব অ্যাকাউন্টের পাসওয়ার্ড <code className="rounded bg-mint px-1.5 py-0.5">{DEMO_PASSWORD}</code>। <Link href="/login" className="link">প্রবেশের পেজে</Link> নাম চাপলেই বসে যায়।</p>
          <div className="card overflow-x-auto" role="region" aria-label="অ্যাকাউন্টের টেবিল" tabIndex={0}><table className="table"><thead><tr><th scope="col">নাম</th><th scope="col">কে</th><th scope="col">কী পরীক্ষা করবেন</th></tr></thead>
            <tbody>{DEMO_ACCOUNTS.map((a) => <tr key={a.username}><td><code>{a.username}</code></td><td>{a.alias}</td><td>{a.use}</td></tr>)}</tbody></table></div>
        </section>
        <section id="walk" className="grid gap-3"><h2>৫ ধাপের পরীক্ষা</h2><p>দুটি ব্রাউজার বা একটি ব্যক্তিগত উইন্ডো থাকলে পরিবার ও স্কুল একসঙ্গে খোলা রাখা যায়।</p>
          <ol className="grid gap-3">{WALK.map(([who, text], i) => <li key={i} className="card flex gap-4"><span className="font-head text-2xl font-bold text-teal">{bn(i + 1)}</span><p><code className="rounded bg-mint px-1.5 py-0.5">{who}</code> {text}</p></li>)}</ol>
          <p>অন্যের তথ্য বন্ধ কি না দেখতে family1-এর অনুরোধের ঠিকানা কপি করে family2 দিয়ে খুলুন। পেজটি পাওয়া যাবে না।</p>
        </section>
        <section id="scribe" className="grid gap-3"><h2>শ্রুতিলেখক খোঁজা</h2>
          <p><Link href="/scribes" className="link">শ্রুতিলেখক পেজে</Link> একটি তারিখ, “এসএসসি” আর বাংলা দিন। দশম শ্রেণি ও এইচএসসির শ্রুতিলেখক বাদ পড়বেন, কারণসহ। একজনকে বেছে family2 দিয়ে অনুরোধ পাঠান, তারপর school-b দিয়ে “এই শ্রুতিলেখক সেদিন পারবেন না” জানান। পরিবার তখন পরের জনকে বাছতে পারবে।</p>
          <p className="text-soft">শ্রেণির সীমা ২০২৫ সালের শ্রুতিলেখক নীতিমালার তফসিল ১ থেকে নেওয়া।</p>
        </section>
        <section id="more" className="grid gap-3"><h2>অন্য ভূমিকার পরীক্ষা</h2>
          <ul className="grid gap-3 md:grid-cols-2">{MORE.map(([who, text]) => <li key={who} className="card"><code className="rounded bg-mint px-1.5 py-0.5">{who}</code> {text}</li>)}</ul>
          <p><Link href="/exams" className="link">পরীক্ষার বিজ্ঞপ্তি</Link>, <Link href="/journey" className="link">যাতায়াতের হিসাব</Link>, <Link href="/guide" className="link">প্রশ্ন করুন</Link> ও <Link href="/resources" className="link">উপকরণ</Link> পেজে অ্যাকাউন্ট লাগে না।</p>
        </section>
        <section id="new" className="grid gap-3"><h2>নতুন ছয়টি সুবিধা</h2><p>এগুলো ৯০টি ফিচারের তালিকার বাইরে, তাই সেই গোনায় ধরা হয়নি।</p>
          <ul className="grid gap-3 md:grid-cols-2">{NEW.map(([name, who, text]) => <li key={name} className="card"><h3>{name}</h3><p><span className="rounded bg-mint px-1.5 py-0.5">{who}</span> {text}</p></li>)}</ul>
        </section>
        <section id="features" className="grid gap-4"><h2>সব ফিচারের অবস্থা</h2>
          <p>মোট {bn(features.length)}টি ফিচারের মধ্যে {bn(count("working"))}টি চলছে, {bn(count("simulated"))}টি বাইরের কাজের অনুকরণ, {bn(count("in progress"))}টি আংশিক আর {bn(count("planned"))}টি পরিকল্পনায়। তালিকাটি রিপোজিটরির <code>docs/FEATURES.md</code> থেকে সরাসরি আসে, তাই ইংরেজিতে লেখা।</p>
          {groups.map((g) => (
            <details key={g} className="card"><summary className="flex flex-wrap items-center justify-between gap-3"><h3 lang="en">{g}</h3><span className="link">তালিকা দেখুন</span></summary>
              <div className="mt-3 overflow-x-auto" role="region" aria-label={`ফিচারের টেবিল: ${g}`} tabIndex={0}><table className="table"><thead><tr><th scope="col">নম্বর</th><th scope="col">ফিচার</th><th scope="col">অবস্থা</th></tr></thead>
                <tbody>{features.filter((f) => f.group === g).map((f) => { const [tone, label] = STATUS[f.status] ?? ["plain", f.status] as [Tone, string]; return <tr key={f.id}><td>{f.id}</td><td lang="en">{f.name}</td><td><Badge tone={tone}>{label}</Badge></td></tr>; })}</tbody></table></div>
            </details>
          ))}
        </section>
        <section id="limits" className="grid gap-3"><h2>সীমা ও গোপনীয়তা</h2>
          <ul className="grid list-disc gap-2 ps-5">
            <li>“মানচিত্র” পেজের ২০টি বাস্তব ঠিকানা ছাড়া সব প্রতিষ্ঠান, শিশু, শ্রুতিলেখক, খরচ ও প্রমাণপত্র কাল্পনিক। কোনো বাস্তব প্রতিষ্ঠানে কিছু পাঠানো হয় না।</li>
            <li>প্রতিষ্ঠানের যাচাই এখানে নমুনা তথ্য। বাস্তবে চালাতে হলে অনুমোদিত প্রতিষ্ঠান, আইনি সম্মতির নিয়ম ও শিশু সুরক্ষার পর্যালোচনা লাগবে।</li>
            <li>“প্রশ্ন করুন” পেজটি শব্দ মিলিয়ে নিয়মে চলে, এতে কোনো AI মডেল নেই। তাই সব প্রশ্ন বোঝে না, আর না বুঝলে মানুষের কাছে পাঠায়।</li>
            <li>বলে প্রশ্ন করলে ব্রাউজার কথাগুলো বাইরের সার্ভারে পাঠাতে পারে। এটি নকল মাইক্রোফোন দিয়ে পরীক্ষা করা, আসল যন্ত্রে হাতে পরীক্ষা হয়নি।</li>
            <li>সংরক্ষণ মানে আবেদন নয়, আর আসনের খবর মানে আসন ধরে রাখা নয়। এসএমএস বা ইমেইল যায় না।</li>
            <li>সুরক্ষার অভিযোগ শুধু এই ডেমোর ভেতরে থাকে। ৯৯৯ বা ১০৯৮-এ কোনো খবর যায় না।</li>
            <li>শ্রুতিলেখকের অনুরোধ মানে শিক্ষা বোর্ডের অনুমোদন নয়।</li>
            <li>থেরাপির তথ্য শুধু সেবার খোঁজ। এটি রোগ নির্ণয় বা চিকিৎসার পরামর্শ নয়।</li>
            <li>পরীক্ষা, কেন্দ্র ও পরীক্ষা অফিস কাল্পনিক। আবেদন কোনো বাস্তব বোর্ডে যায় না, ফি নেওয়া হয় না, পরিচয়পত্রের ছবি রাখা হয় না।</li>
            <li>Google দিয়ে ঢুকলে শুধু পরিবারের অ্যাকাউন্ট খোলে। নাম, ইমেইল বা ছবি নেওয়া হয় না, শুধু অ্যাকাউন্ট চেনার একটি সংকেত থাকে। ডেমোতে শিশুর আসল তথ্য লিখবেন না।</li>
            <li>প্রতি রাতে নমুনা তথ্য আগের অবস্থায় ফেরে, তাই পরীক্ষার অনুরোধ মুছে যেতে পারে।</li>
          </ul>
        </section>
        <section id="made" className="grid gap-3"><h2>যা দিয়ে তৈরি</h2>
          <ul className="grid list-disc gap-2 ps-5">
            <li>Next.js, React, TypeScript, Tailwind CSS আর PostgreSQL। নিজের কম্পিউটারে PGlite চলে, তাই আলাদা ডেটাবেস লাগে না।</li>
            <li>মানচিত্র Leaflet দিয়ে, ছবি © OpenStreetMap contributors। “প্রতিষ্ঠান” পেজের অবস্থান কাল্পনিক, দূরত্ব সরলরেখায় আনুমানিক। আপনার অবস্থান কোথাও পাঠানো বা রাখা হয় না।</li>
            <li>আইকন Lucide, ফন্ট Baloo Da 2 ও Hind Siliguri (OFL)। চলমান দৃশ্যের মানুষ Microsoft Rocketbox (MIT), দৃশ্য চলে three.js (MIT) দিয়ে। ভবনের ছবিগুলো এই প্রকল্পের জন্য Blender-এ বানানো: আকাশ Poly Haven (CC0), ইট, কাঠ ও ঘাসের ছবি three.js-এর নমুনা থেকে, গাছ Babylon.js (CC BY 4.0)।</li>
            <li>AI ব্যবহার: OpenAI Codex পরিকল্পনার নথি সাজাতে সাহায্য করেছে। Anthropic-এর Claude গবেষণা, পরিকল্পনা, কোড ও পরীক্ষায় সাহায্য করেছে। অ্যাপটি নিজে কোনো AI মডেলে তথ্য পাঠায় না।</li>
          </ul>
        </section>
      </div>
      </Beside>
    </div>
  );
}
