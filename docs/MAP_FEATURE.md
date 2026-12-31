# MAP_FEATURE.md
# SHOMAN DANA — Public Institution Discovery Map

## URGENT IMPLEMENTATION REQUEST

I have approximately 20 minutes remaining for development
and testing.

Implement this feature immediately in my existing project.

Repository:
https://github.com/iffat1187/ShomanDana

Website:
https://shomandana.vercel.app/

Do not spend unnecessary time explaining your plan.
Inspect the existing implementation and start coding.

Save this specification as docs/MAP_FEATURE.md for future
reference without replacing the existing CLAUDE.md.

Everything required, including the real institution dataset,
is provided below.

---

# 1. PROJECT CONTEXT

Project Name: Shoman Dana (সমান ডানা)

Domain B — SDG 10
Reduced Inequalities
Target 10.2

Shoman Dana is an inclusive platform helping disadvantaged
children and children with disabilities discover education,
healthcare, rehabilitation, financial assistance and
examination support.

Existing features must continue working, including:

- Google authentication
- Existing role-based dashboards
- Institution discovery
- Nearby scribe matching
- Financial assistance
- Examination management
- Service comparison
- Accessibility settings
- Existing 3D design and animations
- All existing project features

Another developer has implemented 3D frontend improvements.

Preserve their work completely.

The latest inspected main branch includes:

- Google authentication
- Six additional enhancements
- Nearby scribe matching
- Institution map components
- 3D frontend improvements

Integrated commit reference:
7d0c4eb04d7ddf161fc067f5aad1e5ec272a8869

Check whether a newer main branch exists before starting.

---

# 2. DEVELOPMENT SAFETY

If using local Claude Code, use the existing worktree:

D:\ShomanDana-map

Branch:
feature/public-map

Leave the original project folder untouched:

D:\ShomanDana

If using Claude's GitHub coding environment, use a separate
task branch from the latest integrated main branch.

Before editing:

1. Check git status.
2. Read CLAUDE.md.
3. Inspect existing map implementation.
4. Inspect navigation and routing.
5. Check existing dependencies.

Do not:

- Replace the existing application.
- Delete existing features.
- Modify authentication.
- Change environment variables.
- Reset the database.
- Rewrite existing 3D components.
- Introduce unnecessary dependencies.
- Modify production credentials.
- Push, merge or deploy without my approval.

This request extends my internal development window for
this specific local feature.

---

# 3. MAIN FEATURE

Build a completely separate public page.

Route:

/map

Page Name:

শিক্ষা ও চিকিৎসাসেবার মানচিত্র

English Name:

Inclusive Education & Healthcare Map

This page must be accessible to everyone.

No login required.
No registration required.
No child profile required.
No personal information required.
No GPS permission required.

A visitor should be able to open the website, select
মানচিত্র from the navigation and discover institutions
through an interactive Bangladesh map.

The page should help families find:

- Inclusive schools
- Special education institutions
- Autism education services
- Rehabilitation centres
- Physiotherapy services
- Occupational therapy
- Speech therapy
- Hearing support
- Child development centres
- Hospitals providing child development support

Only display services supported by the provided dataset.

---

# 4. READ EXISTING PROJECT FILES

Inspect these files before implementing:

- CLAUDE.md
- package.json
- src/app/layout.tsx
- src/app/nav.ts
- src/app/globals.css
- src/app/institutions/page.tsx
- src/components/branch-map.tsx
- src/components/institutions.tsx
- src/domain/place.ts
- src/domain/format.ts
- next.config.ts

IMPORTANT:

The existing project already has Leaflet and reusable
OpenStreetMap functionality.

Reuse the BranchMap component.

Do not waste time installing another map library.

Do not introduce Google Maps JavaScript API.
Do not require a paid API key.
Do not introduce a new backend.

---

# 5. FILE STRUCTURE

Prefer the following implementation:

src/
  app/
    map/
      page.tsx
      public-map.tsx
      institutions.bd.json

docs/
  MAP_FEATURE.md

Modify the existing navigation file:

src/app/nav.ts

Avoid unnecessary changes to shared files.

Use the existing TypeScript, Next.js, Tailwind CSS,
Lucide React and Bengali typography conventions.

---

# 6. NAVIGATION

Add the following navigation item inside PUBLIC_NAV,
immediately after the institutions link:

["/map", "মানচিত্র"]

The navigation should remain responsive.

The link should appear in both desktop and mobile
public navigation.

Do not remove existing navigation items.

Ensure direct navigation to /map also works for
authenticated users without changing role permissions.

---

# 7. MODERN UI DESIGN

Build a professional, accessible, mobile-friendly,
map-first interface.

The design needs to match my existing Shoman Dana website.

Use existing:

- Green and teal design system
- Bengali fonts
- Rounded buttons
- Soft shadows
- Existing theme variables
- Dark mode
- Accessibility settings
- Existing icon library

Do not redesign the entire website.

Do not create a large hero section.

The interactive map should be the primary visual element.

## Suggested desktop layout

---------------------------------------------------------
সমান ডানা | প্রতিষ্ঠান | মানচিত্র | শ্রুতিলেখক | প্রবেশ করুন
---------------------------------------------------------

শিক্ষা ও চিকিৎসাসেবার মানচিত্র

[ সব ২০ ]  [ শিক্ষা ৫ ]  [ চিকিৎসা ও পুনর্বাসন ১৮ ]

---------------------------------------------------------
|                                                       |
|                 BANGLADESH MAP                        |
|                                                       |
|          📍                 📍                        |
|                                                       |
|                    📍                                 |
|        📍                       📍                    |
|                                                       |
|                    📍                                 |
|                                                       |
|       Zoom controls          Selected location        |
---------------------------------------------------------

[ তালিকা দেখুন ]

---------------------------------------------------------

## Mobile design

- Responsive full-width map
- Compact filter buttons
- Large touch targets
- Comfortable Bengali typography
- Compact selected institution card
- Mobile bottom sheet where practical
- Close button
- No horizontal overflow
- Accessible navigation

The map should use approximately 65–75% of the viewport
height where practical.

---

# 8. MAP IMPLEMENTATION

Reuse:

src/components/branch-map.tsx

Import:

import { BranchMap } from "@/components/branch-map";

The existing component already supports:

- Leaflet
- OpenStreetMap
- Dynamic loading
- Keyboard marker interaction
- Selected markers
- Automatic map bounds
- Attribution
- Tile loading consent
- Tile error handling

Convert the provided institution records into the existing
MapPlace format.

Example:

const places = filteredInstitutions.map((row) => ({
  id: row.id,
  title: row.nameBn,
  note: row.addressBn,
  point: {
    lat: row.lat,
    lng: row.lng,
    demo: false
  }
}))

Use the existing component with its actual props:

<BranchMap
  places={places}
  selected={selectedId}
  onSelect={handleSelection}
  label="বাংলাদেশের শিক্ষা ও চিকিৎসাসেবার মানচিত্র"
  className="h-[65dvh] min-h-[350px]"
/>

Check the actual component types before implementing.

Important:

Do not set centre: true because the current map component
uses that flag to disable marker selection.

Use demo: false only for these published institutional
coordinates.

This flag distinguishes real geographical locations from
fictional locations. It does not establish licensing,
current service availability or institutional partnership.

Preserve the existing OpenStreetMap privacy notice and
the “মানচিত্র দেখান” consent button.

Keep the existing tile attribution visible.

Do not force-enable map consent through session storage.

Do not introduce a location tracking system.

Do not edit the existing CSP unless a real technical
problem is demonstrated.

---

# 9. MAP FILTERS

Build three functional category filters.

## Filter 1

সব

Show all 20 institutions.

## Filter 2

শিক্ষা

Show institutions with a nonempty educationBn field.

Expected result: 5 institutions.

## Filter 3

চিকিৎসা ও পুনর্বাসন

Show institutions with a nonempty careBn field.

Expected result: 18 institutions.

Three institutions provide both education and treatment
or rehabilitation services.

They should appear under both relevant filters.

However, each institution must have only one map marker.

Calculate counts dynamically.

Use the existing toBangla function from:

src/domain/format.ts

Example filtering logic:

const filteredInstitutions = institutions.filter((item) => {
  if (activeFilter === "education") {
    return Boolean(item.educationBn)
  }

  if (activeFilter === "care") {
    return Boolean(item.careBn)
  }

  return true
})

When a filter changes, clear the selected institution
if it is no longer visible.

---

# 10. INSTITUTION DETAILS

When someone clicks a marker, show a compact information
card or mobile bottom sheet containing:

- Institution Bengali name
- Institution English name
- Address or campus location
- Division
- Education service information when available
- Treatment or rehabilitation information when available
- Google Maps location link
- Institution service source
- Coordinate source
- Close button

Example:

সিআরপি সাভার ও উইলিয়াম অ্যান্ড মেরি টেইলর স্কুল

CRP Savar and William & Marie Taylor School

📍 সিআরপি ক্যাম্পাস, চাপাইন, সাভার

শিক্ষা
অন্তর্ভুক্তিমূলক শিক্ষা

চিকিৎসা ও পুনর্বাসন
শিশু পুনর্বাসন ও থেরাপি

[ ম্যাপে খুলুন ]

[ সেবার তথ্য ] [ পিনের উৎস ]

Allow closing the information card using:

- Close button
- Escape key

Keep keyboard focus accessible.

Do not invent:

- Phone numbers
- Ratings
- Reviews
- Service fees
- Opening hours
- Available seats
- Verified licensing
- Appointment availability
- Government approval
- Institutional partnerships

---

# 11. GOOGLE MAPS INTEGRATION

Each institution must have a functional Google Maps link.

Use the provided coordinates.

Example:

const mapUrl =
  `https://www.google.com/maps/search/?api=1&query=${institution.lat}%2C${institution.lng}`

Button text:

ম্যাপে খুলুন

Open external links safely.

Use:

target="_blank"
rel="noopener noreferrer"

No Google Maps API key is required for these external
location links.

Never include the child's or visitor's coordinates.

---

# 12. ACCESSIBILITY AND FALLBACK

Add a collapsible button:

তালিকা দেখুন

This should display an accessible list of the currently
filtered institutions.

Every list item should be selectable and open the same
information as its map marker.

The list must work:

- Before enabling map tiles
- When the internet connection is slow
- If OpenStreetMap tiles fail
- For keyboard users
- For screen-reader users

Use accessible labels, visible focus states and
meaningful button text.

Do not rely exclusively on marker colours.

---

# 13. REAL INSTITUTION DATA

The following dataset contains 20 real institutions
and public healthcare campuses across all eight
divisions of Bangladesh.

Save the JSON array below as:

src/app/map/institutions.bd.json

Use these coordinates exactly as provided.

Do not randomly generate coordinates.
Do not geocode them again.
Do not replace them with fictional institutions.
Do not merge them into the existing fictional booking
or referral database.

Use a static JSON import.

Use explicit TypeScript types.

Suggested type:

type PublicInstitution = {
  id: string
  nameBn: string
  nameEn: string
  division: string
  addressBn: string
  lat: number
  lng: number
  site: string
  educationBn?: string
  careBn?: string
  cdc?: boolean
  sources?: string[]
}

---

# 14. DATA SOURCE RULES

The published coordinates were reviewed on 2026-12-31.

They represent institution sites or hospital campuses.

They have not been physically surveyed as exact entrances.

The site field stores a reference to the coordinate source.

For example:

"site": "map:N621454326"

Generate the source URL:

https://mapcarta.com/N621454326

For example:

"site": "dghs:25763"

Generate the source URL:

https://hrm.dghs.gov.bd/public/facility-registry/facilities/25763/profile?tab=detailed-information

Implement a helper:

function getCoordinateSource(site: string) {
  const [provider, value] = site.split(":")

  if (!value) return null

  if (provider === "map") {
    return `https://mapcarta.com/${value}`
  }

  if (provider === "dghs") {
    return `https://hrm.dghs.gov.bd/public/facility-registry/facilities/${value}/profile?tab=detailed-information`
  }

  return null
}

CDC means Child Development Centre or শিশু বিকাশ কেন্দ্র.

For every record where cdc is true, include the following
service information source:

https://www.bpfbd.org/child-development-center/

Display the following Bengali service text instead of
showing the raw code CDC:

শিশু বিকাশ কেন্দ্র

Additional notice:

হাসপাতালের অবস্থান দেখানো হয়েছে। শিশু বিকাশ কেন্দ্রের
বর্তমান সেবা, কক্ষ ও সময় আগে নিশ্চিত করুন।

Include any additional individual sources supplied
in the sources array.

---

# 15. COMPLETE REAL INSTITUTION JSON DATA

```json
[
  {
    "id": "crp-savar",
    "nameBn": "সিআরপি সাভার ও উইলিয়াম অ্যান্ড মেরি টেইলর স্কুল",
    "nameEn": "CRP Savar and William & Marie Taylor School",
    "division": "Dhaka",
    "addressBn": "সিআরপি ক্যাম্পাস, চাপাইন, সাভার",
    "lat": 23.85625,
    "lng": 90.26591,
    "site": "map:N621454326",
    "educationBn": "উইলিয়াম অ্যান্ড মেরি টেইলর স্কুলে অন্তর্ভুক্তিমূলক শিক্ষা",
    "careBn": "শিশু পুনর্বাসন ও থেরাপি",
    "sources": [
      "https://www.crp-bangladesh.org/node/180",
      "https://www.crp-bangladesh.org/node/160",
      "https://www.crp-bangladesh.org/crp-center/crp-savar-head-office"
    ]
  },
  {
    "id": "sahic-dhaka",
    "nameBn": "সাহিক ও রোজি ফ্লাওয়ার সমন্বিত প্রাক্বিদ্যালয়",
    "nameEn": "SAHIC Dhaka and Rosi Flower Integrated Pre-School",
    "division": "Dhaka",
    "addressBn": "মহাখালী স্বাস্থ্য কমপ্লেক্স, ঢাকা",
    "lat": 23.77735,
    "lng": 90.3996,
    "site": "map:N11939542170",
    "educationBn": "শ্রবণপ্রতিবন্ধী শিশুদের জন্য সমন্বিত প্রাক্প্রাথমিক শিক্ষা",
    "careBn": "শ্রবণসেবা ও স্পিচ থেরাপি",
    "sources": [
      "https://sahic.org/our-services-at-a-glance/",
      "https://sahic.org/contact-us/"
    ]
  },
  {
    "id": "proyash-chattogram",
    "nameBn": "প্রয়াস চট্টগ্রাম",
    "nameEn": "Proyash Chattogram",
    "division": "Chattogram",
    "addressBn": "চট্টগ্রাম সেনানিবাস",
    "lat": 22.42331,
    "lng": 91.8012,
    "site": "map:N6533813119",
    "educationBn": "বিশেষ শিক্ষা ও প্রারম্ভিক বিকাশ কর্মসূচি",
    "careBn": "অকুপেশনাল, ফিজিও ও স্পিচ থেরাপি",
    "sources": [
      "https://www.proyashctg.org/services",
      "https://proyash.edu.bd/page/3/overview-history"
    ]
  },
  {
    "id": "proyash-bogura",
    "nameBn": "প্রয়াস বগুড়া",
    "nameEn": "Proyash Bogura",
    "division": "Rajshahi",
    "addressBn": "মাঝিড়া, বগুড়া সেনানিবাস",
    "lat": 24.79084,
    "lng": 89.39081,
    "site": "map:N12880806193",
    "educationBn": "প্রতিবন্ধী শিশুদের জন্য বিশেষ শিক্ষা ও প্রশিক্ষণ",
    "sources": [
      "https://proyash.edu.bd/page/3/overview-history",
      "https://dailyinqilab.com/bangladesh/news/847257"
    ]
  },
  {
    "id": "swid-chattogram",
    "nameBn": "সুইড বাংলাদেশ, চট্টগ্রাম শাখার বিদ্যালয়",
    "nameEn": "SWID Bangladesh, Chattogram School",
    "division": "Chattogram",
    "addressBn": "জাকির হোসেন রোড, ঝাউতলা, খুলশী",
    "lat": 22.36091,
    "lng": 91.80721,
    "site": "map:N11436637326",
    "educationBn": "বুদ্ধিপ্রতিবন্ধী ও অটিস্টিক শিশুদের জন্য বিশেষ শিক্ষা",
    "sources": [
      "https://swid.org.bd/branch_information/branch_information_1681396615775.pdf#page=1",
      "https://swid.org.bd/quick_search_branch"
    ]
  },
  {
    "id": "crp-mirpur",
    "nameBn": "সিআরপি মিরপুর",
    "nameEn": "CRP Mirpur",
    "division": "Dhaka",
    "addressBn": "প্লট এ/৫, ব্লক এ, সেকশন ১৪, মিরপুর",
    "lat": 23.803751,
    "lng": 90.387159,
    "site": "dghs:25763",
    "careBn": "শিশুদের জন্য পরামর্শ, পুনর্বাসন ও স্পিচ থেরাপি",
    "sources": [
      "https://crp-bangladesh.org/crp-center/crp-mirpur-dhaka"
    ]
  },
  {
    "id": "bshi-dhaka",
    "nameBn": "বাংলাদেশ শিশু হাসপাতাল ও ইনস্টিটিউট",
    "nameEn": "Bangladesh Shishu Hospital and Institute (Dhaka Shishu Hospital)",
    "division": "Dhaka",
    "addressBn": "শেরেবাংলা নগর, ঢাকা",
    "lat": 23.77288,
    "lng": 90.36933,
    "site": "map:N12514065177",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "dmch-dhaka",
    "nameBn": "ঢাকা মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Dhaka Medical College Hospital",
    "division": "Dhaka",
    "addressBn": "ঢাকা মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস",
    "lat": 23.72603,
    "lng": 90.39766,
    "site": "map:N11821823342",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "shsmch-dhaka",
    "nameBn": "শহীদ সোহরাওয়ার্দী মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Shaheed Suhrawardy Medical College Hospital",
    "division": "Dhaka",
    "addressBn": "শেরেবাংলা নগর, ঢাকা",
    "lat": 23.769396359999,
    "lng": 90.371362378111,
    "site": "dghs:47",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "icmh-matuail",
    "nameBn": "শিশু ও মাতৃস্বাস্থ্য ইনস্টিটিউট, মাতুয়াইল",
    "nameEn": "Institute of Child and Mother Health, Matuail",
    "division": "Dhaka",
    "addressBn": "মাতুয়াইল, ঢাকা",
    "lat": 23.693798,
    "lng": 90.466457,
    "site": "dghs:2247",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "fmch-faridpur",
    "nameBn": "ফরিদপুর মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Faridpur Medical College Hospital",
    "division": "Dhaka",
    "addressBn": "পশ্চিম খাবাসপুর, ফরিদপুর",
    "lat": 23.5878294,
    "lng": 89.835176,
    "site": "dghs:104",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "cmch-chattogram",
    "nameBn": "চট্টগ্রাম মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Chattogram Medical College Hospital",
    "division": "Chattogram",
    "addressBn": "চট্টগ্রাম মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস",
    "lat": 22.359108,
    "lng": 91.831036,
    "site": "dghs:751",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "comch-cumilla",
    "nameBn": "কুমিল্লা মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Cumilla Medical College Hospital",
    "division": "Chattogram",
    "addressBn": "কুমিল্লা মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস",
    "lat": 23.45225,
    "lng": 91.20235,
    "site": "map:W1355134420",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "rmch-rajshahi",
    "nameBn": "রাজশাহী মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Rajshahi Medical College Hospital",
    "division": "Rajshahi",
    "addressBn": "রাজশাহী মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস",
    "lat": 24.3720877,
    "lng": 88.5863592,
    "site": "dghs:1554",
    "careBn": "CDC",
    "cdc": true,
    "sources": [
      "https://rmch.gov.bd/wp-content/uploads/2025/05/RMC-Yearbook-2024-Final.pdf#page=164"
    ]
  },
  {
    "id": "szrmch-bogura",
    "nameBn": "শহীদ জিয়াউর রহমান মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Shaheed Ziaur Rahman Medical College Hospital, Bogura",
    "division": "Rajshahi",
    "addressBn": "শহীদ জিয়াউর রহমান মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস, বগুড়া",
    "lat": 24.8267643,
    "lng": 89.3528,
    "site": "dghs:1105",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "somch-sylhet",
    "nameBn": "সিলেট এম এ জি ওসমানী মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Sylhet MAG Osmani Medical College Hospital",
    "division": "Sylhet",
    "addressBn": "ওসমানী মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস, সিলেট",
    "lat": 24.90059,
    "lng": 91.85325,
    "site": "map:W367608421",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "sbmch-barishal",
    "nameBn": "শের-ই-বাংলা মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Sher-e-Bangla Medical College Hospital",
    "division": "Barishal",
    "addressBn": "শের-ই-বাংলা মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস, বরিশাল",
    "lat": 22.68646,
    "lng": 90.36136,
    "site": "map:37336080",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "kmch-khulna",
    "nameBn": "খুলনা মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Khulna Medical College Hospital",
    "division": "Khulna",
    "addressBn": "বয়রা মেইন রোড, খুলনা",
    "lat": 22.82893,
    "lng": 89.53741,
    "site": "map:W551374316",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "mmch-mymensingh",
    "nameBn": "ময়মনসিংহ মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Mymensingh Medical College Hospital",
    "division": "Mymensingh",
    "addressBn": "ময়মনসিংহ মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস",
    "lat": 24.74366,
    "lng": 90.40902,
    "site": "map:W539150070",
    "careBn": "CDC",
    "cdc": true
  },
  {
    "id": "rpmch-rangpur",
    "nameBn": "রংপুর মেডিকেল কলেজ হাসপাতাল",
    "nameEn": "Rangpur Medical College Hospital",
    "division": "Rangpur",
    "addressBn": "রংপুর মেডিকেল কলেজ হাসপাতাল ক্যাম্পাস",
    "lat": 25.76729,
    "lng": 89.2317,
    "site": "map:W180018211",
    "careBn": "CDC",
    "cdc": true
  }
]
```

---

# 16. DATA VALIDATION

Validate the imported dataset.

Expected results:

Total institutions = 20

Education institutions = 5

Treatment and rehabilitation institutions = 18

Institutions providing both categories = 3

Child development hospital campuses = 14

Covered divisions = 8

Requirements:

- No duplicate IDs.
- No duplicate markers.
- No missing latitude or longitude.
- No coordinate swapping.
- No randomly generated positions.
- No markers outside Bangladesh.
- No incorrect zero coordinates.

Leaflet uses [latitude, longitude].

GeoJSON uses [longitude, latitude].

Use Leaflet's expected coordinate order.

---

# 17. OPTIONAL ENHANCEMENTS

Only implement these if the core map is complete and
tested before the remaining time runs out.

Priority 1:
Search institutions by Bengali or English name.

Priority 2:
Filter by division.

Priority 3:
Use different existing Lucide icons for education,
healthcare and combined services.

Priority 4:
Show a reset button that returns to all institutions.

Do not delay the core feature to implement optional
enhancements.

---

# 18. REAL DATA TRANSPARENCY

Provide a short visible Bengali notice:

"এখানে নির্বাচিত বাস্তব প্রতিষ্ঠানের আনুমানিক অবস্থান
দেখানো হয়েছে। যাওয়ার আগে সেবা ও প্রবেশপথ নিশ্চিত করুন।
আবেদনগুলো ডেমো।"

The existing website contains fictional demonstration data.

This new map contains public institution information.

Clearly distinguish the two.

Do not connect these real institution records to existing
simulated booking or referral workflows.

Do not claim that these institutions are official
Shoman Dana partners.

If the existing shared header or footer says that all
institutions are fictional, report the conflicting text
and suggest the smallest wording correction.

Preserve all existing 3D credits and layout.

---

# 19. TIME MANAGEMENT

I have a strict 20-minute implementation target.

Minutes 0–3

- Inspect existing code.
- Read BranchMap component.
- Verify dependencies.
- Create the JSON dataset.
- Create the new route.

Minutes 3–10

- Implement interactive map.
- Display all 20 institutional markers.
- Implement category filtering.
- Connect marker selection.

Minutes 10–15

- Build institution detail cards.
- Add Google Maps links.
- Add source links.
- Add Bengali UI.
- Add navigation link.
- Add accessible list.

Minutes 15–20

- Test functionality.
- Check responsive layout.
- Fix TypeScript errors.
- Verify existing features remain functional.
- Prepare implementation summary.

Prioritize a working map over optional visual effects.

---

# 20. DEVELOPMENT AND TESTING

Use Node.js 22 or later.

If dependencies are missing in the new worktree:

npm ci --prefer-offline --no-audit --no-fund

Run the development server locally:

npm run dev -- --port 3001

Preview:

http://localhost:3001/map

Run relevant checks:

npm run typecheck

Run targeted ESLint on changed TypeScript files.

If time permits, stop the development server and run:

npm run build

Do not run database reset commands against any shared
or production database.

---

# 21. ACCEPTANCE TESTS

Verify each of these behaviours.

TEST 01
A visitor can access /map without logging in.

TEST 02
The map does not ask for GPS permission.

TEST 03
All 20 institutional records are loaded.

TEST 04
All 20 markers are available after enabling map tiles.

TEST 05
Education filter returns 5 institutions.

TEST 06
Treatment filter returns 18 institutions.

TEST 07
CRP Savar appears in both relevant categories.

TEST 08
Clicking a marker opens the correct institution details.

TEST 09
Google Maps opens the correct coordinates.

TEST 10
Source links work correctly.

TEST 11
The page remains usable on a 360px mobile screen.

TEST 12
The accessible list works without map tiles.

TEST 13
Keyboard users can access institution information.

TEST 14
Existing Google authentication remains intact.

TEST 15
Existing 3D homepage remains intact.

TEST 16
Existing institution and scribe pages remain intact.

TEST 17
No private child, staff or scribe location is exposed.

TEST 18
The page contains no fabricated information.

Do not report untested functionality as passed.

---

# 22. FINAL RESPONSE REQUIREMENTS

After implementation, provide:

1. Implementation status.
2. Current Git branch.
3. Base commit.
4. Files created.
5. Files modified.
6. Local preview URL.
7. Number of institutions loaded.
8. Test results.
9. Remaining issues.
10. Exact Git commands for my review and approval.

Do not automatically publish the application.

Do not merge into main without my approval.

Do not overwrite the 3D developer's changes.

Do not change unrelated functionality.

The most important deliverable is a beautiful, functional,
public Bangladesh institution discovery map that families
can use without creating an account.

START IMPLEMENTATION IMMEDIATELY.
