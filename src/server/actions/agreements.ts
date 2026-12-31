"use server";
import type { FormState } from "@/components/form";
import { FIELD_KEYS } from "@/domain/agreement";
import * as agreements from "../agreements";
import { change } from "../change";

type Form = FormState;
const PAIR = ["candidate", "scribe"] as const;

export const open = async (_: Form, data: FormData) => change("officer", data, async (db, actor, r, now) => { await agreements.openAgreement(db, actor, r.id("bookingId"), r.requestId(), now); return ""; });
export const send = async (_: Form, data: FormData) => change([...PAIR], data, async (db, actor, r, now) => {
  const input = { round: r.whole("round", 1, 999, "পেজটি নতুন করে খুলুন"), values: Object.fromEntries(FIELD_KEYS.map((f) => [f, r.note(f, 120)])) };
  r.check();
  await agreements.sendAnswers(db, actor, r.id("id"), input, now);
  return "";
});
export const confirm = async (_: Form, data: FormData) => change([...PAIR], data, async (db, actor, r, now) => { await agreements.confirmAgreement(db, actor, r.id("id"), now); return ""; });
export const leave = async (_: Form, data: FormData) => change([...PAIR], data, async (db, actor, r, now) => {
  if (!r.on("confirm")) r.fail("confirm", "বেরিয়ে যেতে চান, তা নিশ্চিত করুন");
  r.check();
  await agreements.leaveAgreement(db, actor, r.id("id"), now);
  return "";
});
