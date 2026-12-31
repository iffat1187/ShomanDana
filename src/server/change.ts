import "server-only";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/components/form";
import type { Role } from "@/domain/demo";
import { actionActor } from "./auth";
import { getDb, type Db } from "./db";
import { Reader, attempt } from "./form";
import type { Actor } from "./sessions";

/** Checks who is asking, runs the change and refreshes every page that may show it. */
export function change(roles: Role | Role[], data: FormData, work: (db: Db, actor: Actor, r: Reader, now: Date) => Promise<string>): Promise<FormState> {
  return attempt(async () => {
    const actor = await actionActor(...[roles].flat());
    const message = await work(await getDb(), actor, new Reader(data), new Date());
    revalidatePath("/", "layout");
    return message;
  });
}
