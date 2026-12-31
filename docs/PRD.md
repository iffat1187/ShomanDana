# Shoman Dana · Product requirements

**সমান ডানা** · প্রতি শিশুর শিক্ষা, সেবা ও সুযোগ এক ঠিকানায়।

Draft for team review, reconstructed from the existing ShishuSetu plan and 90 original feature descriptions. No previous PRD was present in this folder. This document defines the intended product. [FEATURES.md](FEATURES.md) tracks implementation separately.

## The decision

A family should be able to find a service that meets a child's access needs, request help safely and keep trying if the first provider cannot help. Follow the need until the family confirms service started.

- **One domain:** Domain B, SDG 10 Reduced Inequalities, [UN Target 10.2](https://sdgs.un.org/goals/goal10). The inclusion mechanism is a practical route past disability, poverty, interrupted schooling, lack of a phone or inaccessible communication.
- **Users:** children and trusted adults, including families of blind, low-vision, Deaf, hard-of-hearing, nonspeaking or mobility-impaired learners, children with Down syndrome, low-income families and children in street situations. Ask about actions and preferences, not a mandatory diagnosis. Show inclusive and specialist options where available.
- **Names:** ShishuSetu was the working name. Use Shoman Dana publicly. PorikkhaSetu (পরীক্ষাসেতু) handles exams. Nirbhul (নির্ভুল) checks a candidate and a scribe's understanding independently.
- **Scope:** Savar pilot scenario, four fictional providers, eight programmes, guest search, authenticated family and branch inbox, second referral and family confirmation. The school scribe request uses the same infrastructure. No real enrollments, medical advice, payments, child profiles, direct volunteer contact, official approvals, production data or real provider partnerships.
- **Outcome:** among distinct cases with a full 30 days of observation, count those whose first family confirmation occurred within 30 days of opening. Divide by all mature cases and multiply by 100. No mature cases means “এখনও পর্যাপ্ত তথ্য নেই”. Use a separate count for immediate confirmations. This is a project measure, not the UN's official indicator.

## Four journeys to test

| Journey | Entry and action | System response | Completion and recovery |
| --- | --- | --- | --- |
| Meena's second chance | Guest searches / for Savar, age 8, communication by pictures, BDT 500/month. Family selects A1 at 300. | Family approves a minimal snapshot. School A reports full. Original case stays open. B1 at 450 receives nothing until a fresh grant. | School B offers a visit. The family confirms classes started. Two referrals, one case, one start. If B cannot help, retain the need and offer a wider area by choice. |
| Blind student needs a scribe | Family opens B2 via /apply/:id, specifies a future local exam date and writing language. | School receives a request, separate from volunteer acceptance, authority approval, agreement and attendance. | A school reply is visible on /cases/:id. Invalid dates stay in the form. Future office matching requires separate permission. |
| School re-entry without a phone | Guest or trusted adult finds D1 flexible learning from /. | No sign-in, exact address or certificate needed for information. Show safe institutional next steps. | In P1 an assigned Worker helps under verified authority. No authority means public guidance only. Never invent a guardian. |
| Therapy with stale evidence | Family looks up communication support C1 on /services/:id. | Show dated evidence, block forwarding on expiry and mark unknown cost. | Offer fresh alternatives or a correction path. Do not imply a clinical recommendation. |

## Page and access contract

Core pages are /, /services/:id, /login, /apply/:id, /cases, /cases/:id, /inbox and /docs. [UI_DESIGN.md](UI_DESIGN.md) defines controls, mobile layout, empty states, recovery and the later workspaces. [ROLES.md](ROLES.md) defines permissions of every actor, including roles without their own P0 account.

| Scope | Roles and first task | Exclusion |
| --- | --- | --- |
| Public | Guest searches by need. | No private requests. |
| P0 | Family manages own cases. Staff reply only within their authorized branch. | No other family's data, self-promotion or transferable consent. |
| Pilot | Worker follows assigned cases. Verifier checks independent evidence. Safety handles assigned incidents. Admin manages access. | No blanket child-record access or self-approval. |
| Exam | Candidate manages entries. Scribe answers invitations. Officer reviews eligibility. Centre records arrivals. | Acceptance does not grant approval or permission to see privately held case records. |

## Data, testing and release contract

An organization has branches. Each branch has programmes with independent checks and capacity. One family has many cases. Each referral has one recipient-bound grant and belongs to one case. Only one referral may be active per case. Recheck authority on every read and write. A repeated request returns the previous result only when actor, operation and reviewed payload agree. A withdrawal immediately blocks recipient access.

- [Architecture and interfaces](ARCHITECTURE.md), [logical schema](DATABASE.md) and [decision rules](ALGORITHMS.md) define the agreed contract and transitions. Human decisions remain visible and independent of any future AI.
- [Fixtures and test scenarios](DEMO_DATA.md) define expected results and failure cases. The proposed seven-day capacity, 48-hour reminder and 30-day consent limits are configurable demo assumptions.
- [README release board](../README.md) assigns A, B and C five development hours ending at 5 PM Bangladesh time, followed by one hour for the video and submission. Never cut access control or claim an untested feature.
- P0 targets the twenty original core S rows plus E56 and E59. Other E priorities and team assignments are proposals. P1 adds workflows requiring trusted actors or additional records. P2 adds specialist integrations, automation and deeper verification. All 90 remain in the plan.

## Full requirements register

Original Bangla descriptions are retained for meaning. Each row maps to one observable check and prerequisites in [FEATURES.md](FEATURES.md). The primary actor and route identify where the capability begins or is reviewed. They do not imply exclusive access to every step.

### 1. Find support

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| S01 | অতিথি অনুসন্ধান | Guest | `/` | P0 | লগইন ছাড়া ফল ও বিস্তারিত দেখা। “পাঠান” ধাপে অনুমোদিত অ্যাকাউন্ট লাগবে। |
| S02 | চাহিদা | Guest | `/` | P0 | ব্রেইল, বাংলা ইশারা ভাষা, ছবি দিয়ে যোগাযোগ, ধাপবিহীন প্রবেশ ও নমনীয় সময়। একাধিক শর্ত একসঙ্গে মিলবে। |
| S03 | প্রথমবার সাহায্য | Guest | `/` | P1 | একবারে একটি ছোট প্রশ্ন। বাংলা বা ইংরেজি, ফিরে যাওয়া, বাদ দেওয়া এবং শেষে উত্তর ঠিক করা। |
| S04 | সনদ ছাড়া শুরু | Guest | `/` | P0 | রোগের লেবেল ছাড়াই কার্যকর প্রয়োজন বলা যাবে। সেবার আলাদা যোগ্যতা থাকলে বিস্তারিত অংশে দেখাবে। |
| S05 | সহায়তায় খোঁজা | Worker | `/work` | P1 | অভিভাবক বা ফোন না থাকলে প্রশিক্ষিত কর্মী প্রকাশ্য তথ্য খুঁজবেন। তথ্য পাঠানোর আগে অনুমোদিত প্রক্রিয়া ও শিশুর মতামত। |
| S06 | শিক্ষা | Guest | `/` | P0 | সাধারণ স্কুলে সহায়তা, বিশেষায়িত শিক্ষা ও বিকল্প শিক্ষার সুযোগকে সেবার বৈশিষ্ট্য দিয়ে মিলিয়ে দেখানো। |
| S07 | স্বাস্থ্য ও থেরাপি | Guest | `/services/:id` | P0 | সেবা, বয়স, যোগাযোগ ও সাক্ষাতের পদ্ধতি। চিকিৎসা বা রোগ নির্ণয়ের পরামর্শ নয়। অপ্রমাণিত সেবায় পাঠানো বন্ধ। |
| S08 | উপকরণ ও অর্থ | Guest | `/` | P0 | বই ও ফি সহায়তার নমুনা তালিকা। আবেদন আর অর্থ মঞ্জুরির পার্থক্য পরিষ্কার। যন্ত্র, খাবার ও যাতায়াত সহায়তা P1। |
| S09 | তুলনাযোগ্য ফল | Guest | `/` | P0 | কার্ডে একই ক্রমে ফি, সময়, সুবিধা ও মিলের কারণ। অনিশ্চিত তথ্যকে “জেনে নিন” দেখানো। পাশাপাশি তুলনা P1। |
| S10 | কোনো মিল নেই | Guest | `/` | P0 | কোন শর্তে ঘাটতি তা দেখান। পরিবারের সিদ্ধান্তে অন্য এলাকায় খোঁজা যাবে। অপরিহার্য সুবিধা নিজে থেকে বাদ যাবে না। |

### 2. Connect and follow up

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| S11 | শাখা ও সেবা | Guest | `/services/:id` | P0 | এক শাখার একাধিক কর্মসূচি। প্রতিটির বয়স, সময়, ব্যয়, ভাষা, সুবিধা ও আবেদন অবস্থা আলাদা। |
| S12 | যাচাই | Guest | `/services/:id` | P0 | কাল্পনিক প্রমাণের অবস্থা, পর্যালোচনার তারিখ ও মেয়াদ। মেয়াদ পেরোলে পাঠানো বন্ধ। স্বাধীন পর্যালোচনার UI হবে P1-এ। |
| S13 | বর্তমান অবস্থা | Guest | `/` | P0 | আবেদন নিচ্ছে, অপেক্ষমাণ, বন্ধ বা অজানা। পুরোনো তথ্য নিশ্চিত হিসেবে দেখাবে না। আসন সংখ্যা সংরক্ষণ নেই। |
| S14 | যাওয়ার প্রস্তুতি | Guest | `/services/:id` | P1 | গেট থেকে কক্ষ, র‍্যাম্প, লিফট, টয়লেট, যোগাযোগ ও কী সঙ্গে আনতে হবে। তথ্যদাতা ও তারিখ লিখুন। |
| S15 | ভুল তথ্য জানানো | Family | `/services/:id` | P1 | ভুল ফি বা যোগাযোগের অভিযোগ ব্যক্তিগতভাবে যাবে। পর্যালোচক ঠিক করবেন। সরাসরি তালিকার তথ্য বদলাবে না। |
| S16 | স্পষ্ট অনুমতি | Family | `/apply/:id` | P0 | প্রাপক, উদ্দেশ্য, ক্ষেত্র ও মেয়াদ দেখে সম্মতি। প্রত্যাহারের পর নতুন করে পড়া ও পাঠানো বন্ধ। |
| S17 | ইনবক্স | Staff | `/inbox` | P0 | শাখার কর্মী সাক্ষাৎ প্রস্তাব করবেন বা বাধা জানাবেন। একই প্রচেষ্টায় পরস্পরবিরোধী দ্বিতীয় সিদ্ধান্ত আটকাবে। |
| S18 | বিকল্প | Family | `/cases/:id` | P0 | ব্যর্থ সেবাটি বাদ দিয়ে মূল চাহিদায় নতুন ফল। কেস একই। দ্বিতীয় প্রতিষ্ঠানে নতুন নির্দেশ ও অনুমতি ছাড়া একটিও তথ্য যাবে না। |
| S19 | অনুসরণ | Family | `/cases` | P0 | কে উত্তর দেবে ও সময় কখন পেরোবে দেখান। বিলম্ব হলে পরিবারের করণীয় দিন। P1-এ কর্মীর দায়িত্ব ও কাজের তালিকা। |
| S20 | সত্যিকারের ফল | Family | `/cases/:id` | P0 | সাক্ষাৎ প্রস্তাব, সেবা শুরু ও এখনও সেবা না পাওয়া পৃথক। পরিবার নিশ্চিত না করা পর্যন্ত সাফল্য গণনা হবে না। |

### 3. Keep support accessible

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| S21 | সহায়তার পরিকল্পনা | Family | `/plan` | P1 | শিশুর মতামত নিয়ে একটি লক্ষ্য বাছাই। শিক্ষা ও থেরাপি দুটি আলাদা কেসে থাকবে, প্রতিটির দায়িত্ব ও পরের তারিখ থাকবে। |
| S22 | স্কুলে ফেরা | Guest | `/` | P0 | পথপরিস্থিতিতে থাকা বা পড়াশোনা থেমে যাওয়া শিশুর জন্য নমনীয় শিক্ষার বিকল্প। নথি ও নিরাপদ যোগাযোগে কর্মীর সহায়তা P1। |
| S23 | পরীক্ষাসেতু | Family | `/apply/:id` | P0 | স্কুলের মাধ্যমে শ্রুতিলেখক চাওয়া। তারিখ ও ভাষা নিয়ে স্কুলে পাঠানো। অনুরোধ জমা, অনুমোদন ও বাস্তব সহায়তা ভিন্ন ঘটনা। |
| S24 | পরিবারের প্রস্তুতি | Family | `/plan` | P1 | সাক্ষাতের প্রশ্ন, উপকরণের তালিকা, যাচাই করা অভিভাবক সহায়তা গোষ্ঠী। কোনো শিশুর তথ্য প্রকাশ করে সদস্য খোঁজা হবে না। |
| S25 | মোট খরচ | Family | `/plan` | P1 | যাতায়াত, মাসিক ফি ও এককালীন ব্যয় আলাদা। শুধু নিশ্চিত ছাড় বিয়োগ। অজানা খরচ থাকলে অসম্পূর্ণ হিসাব লিখুন। |
| S26 | নিরাপদ যোগাযোগ | Staff | `/inbox` | P0 | প্রতিষ্ঠানের নির্ধারিত উত্তর। ফোন, ছবি, সুনির্দিষ্ট অবস্থান, শিশুর প্রকাশ্য প্রোফাইল ও স্বেচ্ছাসেবকের ব্যক্তিগত চ্যাট বাদ। |
| S27 | সীমিত প্রবেশ | Staff | `/inbox` | P0 | মালিক, শাখা ও অনুমতি যাচাই। কে কখন কোন অবস্থা বদলেছেন তার রেকর্ড। লগে সংবেদনশীল বর্ণনা থাকবে না। |
| S28 | বঞ্চনার কারণ | Admin | `/admin` | P1 | অঞ্চলভিত্তিক অপেক্ষা, আর্থিক বাধা ও সেবার ঘাটতি। ছোট দল গোপন রাখুন। একই কেসের একাধিক প্রচেষ্টা আলাদা শিশু হিসেবে গুনবেন না। |
| S29 | বাংলা সহায়ক | Guest | `/guide` | P2 | যাচাই করা তথ্য থেকে লেখা বা কথায় উত্তর। সূত্র ও তারিখ দেখাবে। অজানা হলে কর্মীর পথ জানাবে। |
| S30 | শিক্ষাসামগ্রী | Guest | `/resources` | P2 | অনুমোদিত অডিও, ব্রেইল, বড় হরফ, সহজ ভাষা ও ইশারা ভাষার ভিডিও। প্রকাশের আগে ব্যবহারকারী ও শিক্ষকের পর্যালোচনা। |

### 4. Exam planning

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| E01 | পরীক্ষা খোঁজা | Guest | `/exams` | P1 | /exams-এ বোর্ড, ভর্তি ও প্রাসঙ্গিক পরীক্ষা। অঞ্চল, খরচ ও তারিখ দিয়ে তালিকা ছোট করে পছন্দ সংরক্ষণ। |
| E02 | তথ্যসূত্র | Guest | `/exams/:id` | P1 | /exams/:id-তে কর্তৃপক্ষ, মূল বিজ্ঞপ্তি, প্রকাশ, সংশোধন ও যাচাইয়ের তারিখ। বাতিল সময়সীমা আলাদা। |
| E03 | যোগ্যতা | Candidate | `/exams/:id` | P1 | প্রকাশিত শর্তের সঙ্গে দেওয়া তথ্য মিলিয়ে কোনটি মিলেছে বা অজানা দেখান। অস্পষ্ট হলে দপ্তরে পাঠান। |
| E04 | আজকের কাজ | Candidate | `/exam-home` | P1 | /exam-home-এ সবচেয়ে কাছের অসম্পূর্ণ ধাপ, শেষ সময় ও কার সাহায্য দরকার। P0-তে কেস পেজে একই ধারণা। |
| E05 | প্রথম পরীক্ষা | Candidate | `/entries/:id` | P1 | সহজ ভাষায় বিজ্ঞপ্তি থেকে ধাপে ধাপে তালিকা, সম্পূর্ণতার হিসাব ও মূল উৎস। পরে ফিরে এসে শুরু করা যাবে। |
| E06 | খসড়া | Candidate | `/entries/:id` | P1 | প্রয়োজন ও ভাষা নতুন ফর্মে আনতে সম্মতি নিন। পূর্বের মঞ্জুরি নতুন সেশনে কার্যকর ধরে নেবেন না। |
| E07 | নথি | Candidate | `/entries/:id` | P1 | /entries/:id-তে কী লাগবে, কী নেই, কী বদলাতে হবে। নমুনা চিহ্ন ব্যবহার, ব্যক্তিগত প্রবেশপত্র প্রকাশ নয়। |
| E08 | আবেদন ও ফি | Candidate | `/entries/:id` | P1 | মূল কর্তৃপক্ষের লিংক খুলুন। ফর্ম পাঠানো ও অর্থপ্রদান দুটি আলাদা অবস্থা। নিজে জানানো ফলের পাশে পরিচয় দিন। |
| E09 | প্রবেশপত্র মিল | Candidate | `/entries/:id` | P1 | পরীক্ষা, কক্ষ, কেন্দ্র, তারিখ ও রিপোর্টিং সময়ের পার্থক্য আলাদা দেখান। স্বয়ংক্রিয়ভাবে মূল তথ্য বদলাবে না। |
| E10 | রুটিন | Candidate | `/calendar` | P1 | /calendar-এ বিষয়, পূর্ণ তারিখ, কেন্দ্র, কক্ষ, সাক্ষাৎস্থান, রিপোর্টিং ও অনুমোদিত অতিরিক্ত সময় যোগ বা সংশোধন। |

### 5. Scribes and approval

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| E11 | মনোনয়ন | Candidate | `/entries/:id/support` | P1 | /entries/:id/support-এ প্রধান ও বিকল্প হিসেবে দুই আলাদা ব্যক্তির পছন্দ, অথবা “দপ্তরের সাহায্য চাই”। |
| E12 | প্রোফাইল | Scribe | `/scribe/profile` | P1 | /scribe/profile-এ শিক্ষাস্তর, বিষয়, ভাষা, লেখার দক্ষতা ও যাচাই। প্রমাণ কেবল যাচাইকারী দেখবেন। |
| E13 | সময় | Scribe | `/scribe/calendar` | P1 | /scribe/calendar-এ সময়, অঞ্চল ও ব্যক্তিগত ব্যস্ততা। অন্যরা ব্যস্ততার কারণ জানতে পারবেন না। |
| E14 | আমন্ত্রণ | Scribe | `/scribe/invites` | P1 | /scribe/invites-এ প্রতিটি তারিখের দায়িত্ব, শুরু ও শেষ। একটি তারিখে সম্মতি দিলে অন্য কোনো তারিখ নিশ্চিত হবে না। |
| E15 | উপস্থিতির সময় | Scribe | `/scribe/calendar` | P1 | রিপোর্টিং থেকে পরীক্ষা শেষ ও অনুমোদিত বাড়তি সময় পর্যন্ত ধরুন। একই সময়ে প্রধান ও বিকল্প দুই দায়িত্বও চলবে না। |
| E16 | প্রার্থী বাছাই | Officer | `/office/review` | P1 | ভাষা, নিয়ম, যাচাই, সময় ও যাত্রা মিলিয়ে প্রার্থী। মিলের কারণ দেখান এবং পরিবর্তন চাওয়ার সুযোগ দিন। |
| E17 | ন্যায্য বণ্টন | Officer | `/office/review` | P2 | একই শিফটে উপযুক্ত পরীক্ষার্থী ও শ্রুতিলেখকের জোড়া তৈরি করুন। সর্বাধিক প্রধান জোড়া ঠিক করে অবশিষ্টদের দিয়ে বিকল্প বাছুন। |
| E18 | নিয়ম যাচাই | Officer | `/office/review` | P1 | অফিসের প্রকাশিত নিয়ম ও সংস্করণ দেখান। অজানা শর্তে কর্মকর্তার পর্যালোচনা। সবার জন্য অনুমানভিত্তিক একটি যোগ্যতা নয়। |
| E19 | সিদ্ধান্ত | Officer | `/office/review` | P1 | /office/review-তে সংশোধন, অনুমোদন বা প্রত্যাখ্যান। পত্র, ব্যক্তি, কারণ, সময় ও কর্মকর্তা সংরক্ষণ। |
| E20 | পরিচিতি | Candidate | `/entries/:id/support` | P1 | প্রতিষ্ঠানের তত্ত্বাবধানে ছোট অনুশীলন, নমুনা ছক বা অনুচ্ছেদ। পরীক্ষার্থী গোপনে পরিবর্তন চাইতে পারবেন। |

### 6. Nirbhul

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| E21 | আমন্ত্রণ | Officer | `/office/review` | P1 | এক পত্র ও দুই অনুমোদিত অংশগ্রহণকারীর জন্য সময়সীমাসহ একবার ব্যবহারযোগ্য আমন্ত্রণ। পরিচয় ও পত্র মিললেই খুলবে। |
| E22 | স্বাধীন উত্তর | Candidate | `/agreements/:id` | P1 | দুই পক্ষ জমা দেওয়ার আগে অন্যজনের উত্তর সার্ভার থেকেও পাঠাবেন না। জমা হয়েছে কি না শুধু সেটি দেখান। |
| E23 | পাঁচটি বিষয় | Candidate | `/agreements/:id` | P1 | তারিখ, শুরু, কেন্দ্র, কক্ষ এবং সাক্ষাৎস্থান। উপস্থিতির সময়, সমাপ্তি ও লেখার ভাষা অতিরিক্ত তথ্য হিসেবে পাশে। |
| E24 | অফিসের সূত্র | Officer | `/office/review` | P1 | অফিসের বর্তমান সংস্করণ না থাকলে “পর্যালোচনা দরকার”। দুইজনের উত্তর মিললেও অনুমোদিত ঘোষণা নয়। |
| E25 | পার্থক্য | Candidate | `/agreements/:id` | P1 | রাউন্ড শেষ হলে অমিলের অংশে দুজনের লেখা ও অফিসের তথ্য মূল লেবেলসহ দিন। শুধু রং ব্যবহার করবেন না। |
| E26 | সংশোধন | Candidate | `/agreements/:id` | P1 | যেসব মান মেলেনি সেগুলো পুনরায় খুলুন। একই সংস্করণের সঠিক উত্তর অপরিবর্তিত থাকবে। |
| E27 | নিশ্চিতকরণ | Scribe | `/agreements/:id` | P1 | দুইজন আলাদাভাবে চূড়ান্ত তথ্য নিশ্চিত করবেন। একই পক্ষের দুবার চাপ একটি নিশ্চিতকরণ হিসেবে গণ্য। |
| E28 | পরিবর্তন | Officer | `/office/review` | P1 | সময়, কক্ষ, পত্র বা ব্যক্তি বদলালে পুরোনো সম্মতি অকার্যকর। বর্তমান জুটির জন্য নতুন করে যাচাই। |
| E29 | ছবি ও সংখ্যা | Candidate | `/agreements/:id` | P2 | বাংলা অঙ্ক, লেখা, লেবেল দেওয়া প্রতীক, কিবোর্ড ও পড়ে শোনানোর উপযোগী পাঠ। ছবি একমাত্র সংকেত হবে না। |
| E30 | প্রাপ্তির কপি | Candidate | `/agreements/:id/receipt` | P2 | /agreements/:id/receipt-এ তারিখ ও সংস্করণসহ লেখা বা প্রিন্ট। পুরোনো হলে সতর্কতা। যেকোনো পক্ষ যাচাই বন্ধ করতে পারবেন। |

### 7. Exam day

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| E31 | পত্রের অবস্থা | Candidate | `/entries/:id/day` | P1 | অনুরোধ নেই, কাউকে পাওয়া যায়নি, ঝুঁকি আছে অথবা প্রস্তুত। প্রতিটির নিচে অসম্পূর্ণ শর্ত ও দায়িত্বপ্রাপ্ত ব্যক্তি লিখুন। |
| E32 | সাত দিনের তালিকা | Officer | `/office/review` | P1 | পরবর্তী সাত দিনের অসম্পূর্ণ অনুমোদন, বিকল্পের ঘাটতি ও সাক্ষাৎ সাজান। কেন্দ্রের লিখিত নোটিশ পাঠানোর অবস্থাও রাখুন। |
| E33 | অন্য সহায়তা | Candidate | `/entries/:id/support` | P1 | ধাপবিহীন প্রবেশ, লিখিত নির্দেশনা ও আসন আলাদাভাবে চাওয়া যাবে। প্রতিটির সিদ্ধান্ত আলাদা। |
| E34 | কেন্দ্র নির্দেশিকা | Candidate | `/entries/:id/day` | P1 | গেট, কক্ষ, সুলভ টয়লেট ও হেল্প ডেস্কের পথ লেখায় দিন। যাচাইয়ের তারিখ ও অজানা তথ্য দেখান। |
| E35 | মহড়া | Candidate | `/entries/:id/day` | P2 | বাড়ি থেকে চলার প্রস্তুতি, উপস্থিতি জানানো ও কক্ষ বদলের পরিস্থিতি অনুশীলন। টেক্সট এবং ব্যবহারযোগ্য নির্দেশনা রাখুন। |
| E36 | এক শিফট বাদ | Scribe | `/scribe/invites` | P1 | শ্রুতিলেখক নির্দিষ্ট দায়িত্ব ছাড়লে শুধু তার সময় খালি হবে। পরীক্ষার্থী ও কর্মকর্তাকে জানান। পরীক্ষা বাতিল হবে না। |
| E37 | বিকল্প চালু | Officer | `/office/review` | P1 | আগে অনুমোদিত বিকল্পের সময় ও আগ্রহ আবার যাচাই। পরীক্ষার্থীর পছন্দ এবং নতুন জুটির নিশ্চিতকরণের পর সক্রিয়। |
| E38 | খুঁজে পাচ্ছি না | Candidate | `/help` | P1 | /help-এ একবার চাপলে কর্মীর সহায়তা কেস খুলবে। পরিচিত সহায়তা ডেস্কের নির্দেশ দিন। বারবার চাপে নতুন কেস নয়। |
| E39 | বিকল্প নেই | Officer | `/office/review` | P1 | দায়িত্বপ্রাপ্ত কর্মকর্তা, পরের আপডেটের সময় ও অফিসের যোগাযোগ দেখান। সমাধানের প্রমাণ ছাড়া বন্ধ নয়। |
| E40 | কেন্দ্রের হাজিরা | Centre | `/centre` | P1 | অনুপস্থিত সহায়তা আগে দেখান। কর্মী পরিচয় যাচাই করে আগমন নথিবদ্ধ করবেন। পরীক্ষার্থী ব্যক্তিগতভাবে সমস্যা জানাতে পারবেন। |

### 8. Journey and cost

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| E41 | রুটিনে সংঘাত | Candidate | `/calendar` | P1 | আগের পরীক্ষার প্রকৃত শেষের সঙ্গে পরের রিপোর্টিং সময় তুলনা। অনুমোদিত অতিরিক্ত সময় একবারই যোগ করুন। |
| E42 | যাত্রা হিসাব | Guest | `/journey` | P1 | পরের রিপোর্টিং থেকে আগের শেষ, যাত্রা, সম্ভাব্য দেরি ও বিশ্রাম বাদ দিন। ঋণাত্মক হলে সময়ের ঘাটতি লিখুন। |
| E43 | বাজেট | Candidate | `/journey` | P1 | ফি, যাত্রা, খাবার ও থাকার খরচ একবার গুনুন। নিশ্চিত সহায়তা ও নিজের বাজেট বাদ দিয়ে প্রয়োজনীয় বাড়তি অর্থ দেখান। |
| E44 | বিকল্প | Candidate | `/journey` | P1 | ভিন্ন পথ বা অনুমোদিত কেন্দ্রের সময় ও ব্যয় তুলনা। শিক্ষার্থীর সিদ্ধান্ত ছাড়া কোনো পরীক্ষা সরবে না। |
| E45 | নোটিশ পরিবর্তন | Officer | `/office/review` | P1 | আগের ও নতুন বিজ্ঞপ্তির সময়, কক্ষ ও কেন্দ্রের পার্থক্য, সূত্র এবং কে দেখেছেন তা লিখুন। |
| E46 | পুনর্গণনা | Candidate | `/calendar` | P1 | পরিবর্তিত পত্র ও তার আগের এবং পরের যাত্রা পুনর্গণনা। প্রভাবিত বরাদ্দ ও সম্মতিগুলোই আবার মিলবে। |
| E47 | আপডেট | Candidate | `/updates` | P1 | /updates-এ আমন্ত্রণ, সিদ্ধান্ত, বদল, প্রত্যাহার ও সাহায্যের উত্তর। অপঠিত তালিকা। P0-তে কেসের সময়রেখা। |
| E48 | পরিবারকে জানানো | Candidate | `/updates` | P2 | সম্মতি নিয়ে নির্দিষ্ট প্রাপককে আগমনের নমুনা বার্তা দেখান। সঠিক অবস্থান বা বিশেষ সহায়তার তথ্য থাকবে না। |
| E49 | প্রিন্ট | Candidate | `/calendar/print` | P1 | /calendar/print-এ সময়, সাক্ষাৎস্থান, অফিসের যোগাযোগ ও তৈরির তারিখ। পুরোনো কপি হলে আবার দেখার নির্দেশ। |
| E50 | নিরাপদ যাতায়াত | Candidate | `/journey` | P2 | যাচাই করা অংশীদার, পরিবার ও সুরক্ষা পর্যালোচনা ছাড়া আবাসন বা যাত্রায় সংযোগ নয়। শিশুর পথ প্রকাশ নয়। |

### 9. After the exam and shared services

| ID | Requirement | Actor | Route | Priority | Observable behavior |
| --- | --- | --- | --- | --- | --- |
| E51 | ফলাফল | Candidate | `/results` | P1 | /results-এ সরকারি ফল প্রকাশের লিংক। পরীক্ষার্থী নিজে ফল লিখলে তা নিজস্ব তথ্য হিসেবে চিহ্নিত ও ব্যক্তিগত থাকবে। |
| E52 | পুনর্বিবেচনা | Candidate | `/results` | P1 | ফল পুনর্নিরীক্ষা এবং সহায়তা না পাওয়ার অভিযোগ আলাদাভাবে দেখান। সংশ্লিষ্ট কর্তৃপক্ষ ও সময়সীমা নিশ্চিত করুন। |
| E53 | পরের পদক্ষেপ | Candidate | `/next` | P1 | /next-এ সাক্ষাৎকার, বিষয় নির্বাচন, ভর্তি বা আবার পরীক্ষার জন্য সময় ও কাজ। পুরোনো সেমিস্টার সুরক্ষিত থাকবে। |
| E54 | সেবার রেকর্ড | Scribe | `/scribe/profile` | P2 | শ্রুতিলেখকের যাচাই করা উপস্থিতি থেকে প্রতিষ্ঠানের সনদ দেওয়ার সুযোগ। কেবল সম্মতি দেওয়ায় সনদ নয়। |
| E55 | ঘাটতি | Officer | `/office/review` | P2 | শিফট ও ভাষাভিত্তিক চাহিদা, পাওয়া সহায়তা ও উপস্থিতি আলাদা গুনুন। কম সংখ্যার দলে পরিচয় গোপন রাখুন। |
| E56 | অ্যাকাউন্ট | Family | `/login` | P0 | মালিক, শাখা ও কেন্দ্রে সীমিত প্রবেশ। লেবেল, কিবোর্ড ও দৃশ্যমান ফোকাস P0 থেকেই। পরীক্ষার ভূমিকা পরে। |
| E57 | ভাষা ও প্রদর্শন | Family | `/settings` | P1 | /settings-এ বাংলা, ইংরেজি, বাংলা সংখ্যা, বড় লেখা, গাঢ় রং ও পড়ে শোনানোর পছন্দ। P0-তে বাংলা। |
| E58 | নমুনা ও অ্যাডমিন | Admin | `/admin` | P1 | নির্ধারিত নমুনা অ্যাকাউন্ট এবং আলাদা পরীক্ষার ডেটা। P0-তে কর্মী ও পরিবার। ভবিষ্যতে কেন্দ্র ও পত্র পরিচালনার প্যানেল। |
| E59 | ইতিহাস ও পরীক্ষা | Staff | `/docs` | P0 | P0 থেকেই সিদ্ধান্তের রেকর্ড, সীমা, সেটআপ, লগইন ও পুনরাবৃত্ত পরীক্ষার নির্দেশনা। অফিসের সংশোধনের ইতিহাস পরের ধাপে। |
| E60 | ভবিষ্যৎ সংযোগ | Candidate | `/settings` | P2 | রুটিন পড়ে খসড়া তৈরি, সম্মতিতে কণ্ঠ ইনপুট, অফলাইন পাঠ, ইশারা ভাষা, বাস্তব নোটিশ। প্রতিটি সংযোগের আগে ব্যবহারকারী যাচাই। |

## Coverage audit

30 S rows and 60 E rows. No missing or duplicate IDs at creation. P0 = 22, P1 = 57, P2 = 11. The implementation status of every item starts as planned. See [open decisions](../README.md#open-decisions) before development.
