"use server";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form";
import { actionActor } from "../auth";
import { getDb } from "../db";
import { Refusal } from "../errors";
import { Reader, attempt } from "../form";
import { resetDemo } from "../seed";

export async function resetAll(_: FormState, data: FormData): Promise<FormState> {
  return attempt(async () => {
    await actionActor("admin");
    if (!new Reader(data).on("confirm")) throw new Refusal(422, "শুরু করার আগে ঘরে টিক দিন।");
    await resetDemo(await getDb(), new Date());
    revalidatePath("/", "layout");
    return "ডেমো আগের অবস্থায় ফিরেছে।";
  });
}
