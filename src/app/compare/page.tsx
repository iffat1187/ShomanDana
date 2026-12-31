import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompareView } from "@/components/compare";
import { PageHead } from "@/components/ui";
import { currentActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { viewer } from "@/server/family";

export const metadata: Metadata = { title: "সেবার তুলনা" };

export default async function Compare() {
  const actor = await currentActor();
  if (actor && actor.role !== "family") notFound();
  return (
    <div className="wrap py-9">
      <PageHead who="therapy" title="পাশাপাশি দেখুন">কোনটি আপনার শিশুর জন্য ঠিক, তা আপনিই ঠিক করবেন। এখানে শুধু জানা আর অজানা তথ্য পাশাপাশি রাখা আছে।</PageHead>
      <CompareView viewer={await viewer(await getDb(), actor)} />
    </div>
  );
}
