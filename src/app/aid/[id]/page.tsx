import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AidSearch } from "@/components/aid";
import { Beside, PageHead } from "@/components/ui";
import { currentActor } from "@/server/auth";
import { getService } from "@/server/catalogue";
import { getDb } from "@/server/db";
import { isId } from "@/server/form";

export const metadata: Metadata = { title: "ফি সহায়তা খুঁজুন" };

/** Only the public service number is in the address. The family's answers stay in the browser tab. */
export default async function Aid({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await currentActor();
  if (actor && actor.role !== "family") notFound();
  const school = isId(id) ? await getService(await getDb(), id) : null;
  if (!school || school.kind === "fee_help" || school.kind === "scribe") notFound();
  return (
    <div className="wrap py-9">
      <PageHead who="fees" title="ফি সহায়তা খুঁজুন">সেবাটি আপনার জন্য মেলে, শুধু খরচ বাজেটের বেশি। এই খোঁজ স্কুলের খোঁজ থেকে আলাদা।</PageHead>
      <Beside who="fees"><AidSearch school={school} /></Beside>
    </div>
  );
}
