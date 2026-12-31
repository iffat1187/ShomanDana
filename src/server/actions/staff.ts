"use server";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { DECLINE_REASONS } from "@/domain/options";
import { actionActor } from "../auth";
import { getDb } from "../db";
import { Reader, attempt } from "../form";
import { replyToRequest } from "../requests";

export async function reply(_: FormState, data: FormData): Promise<FormState> {
  return attempt(async () => {
    const actor = await actionActor("staff");
    const r = new Reader(data);
    const kind = r.one("kind", { visit: 1, decline: 1 }, "উত্তর বেছে নিন");
    const base = { requestId: r.requestId(), version: r.whole("version", 1, 9999, "পেজটি নতুন করে খুলুন") };
    const input = kind === "visit"
      ? { ...base, kind, visitAt: r.time("visitAt", "সাক্ষাতের তারিখ ও সময় দিন") }
      : { ...base, kind: "decline" as const, reason: r.one("reason", DECLINE_REASONS, "কারণ বেছে নিন") };
    r.check();
    await replyToRequest(await getDb(), actor, r.id("referralId"), input, new Date());
    redirect(`/inbox?done=${kind}`);
  });
}
