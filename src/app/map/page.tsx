import type { Metadata } from "next";
import { Notice } from "@/components/ui";
import rows from "./institutions.bd.json";
import { PublicMap, type PublicInstitution } from "./public-map";

export const metadata: Metadata = {
  title: "শিক্ষা ও চিকিৎসাসেবার মানচিত্র",
  description: "বাংলাদেশের আট বিভাগে প্রতিবন্ধী শিশুদের শিক্ষা, থেরাপি ও শিশু বিকাশ কেন্দ্র কোথায় আছে, মানচিত্রে দেখুন।",
};

/** Real places from public sources. They stay out of the database, so no demo request can ever reach them. */
export default function MapPage() {
  return (
    <div className="wrap grid gap-5 py-7">
      <div><h1>শিক্ষা ও চিকিৎসাসেবার মানচিত্র</h1><p lang="en" className="text-soft">Inclusive Education &amp; Healthcare Map</p></div>
      <PublicMap institutions={rows as PublicInstitution[]} />
      <Notice tone="warn">এখানে নির্বাচিত বাস্তব প্রতিষ্ঠানের আনুমানিক অবস্থান দেখানো হয়েছে। যাওয়ার আগে সেবা ও প্রবেশপথ নিশ্চিত করুন। আবেদনগুলো ডেমো। প্রতিষ্ঠানগুলো সমান ডানার অংশীদার নয়।</Notice>
    </div>
  );
}
