import "server-only";
import { randomUUID } from "node:crypto";
import { unstable_rethrow, notFound as missing } from "next/navigation";
import type { FormState } from "@/components/form";
import { fromDhakaInput, isDay, parseWhole } from "@/domain/format";
import { Refusal } from "./errors";

/** Runs a change and turns an expected refusal into a message beside the form. */
export async function attempt(work: () => Promise<string | void>): Promise<FormState> {
  try {
    return { ok: (await work()) || undefined, stamp: Date.now() };
  } catch (error) {
    unstable_rethrow(error);
    // Refused access leaves a trace with no names, answers or record numbers.
    if (error instanceof Refusal && [401, 403, 404].includes(error.status)) console.warn(JSON.stringify({ event: "denied", status: error.status }));
    if (error instanceof Refusal) return { error: error.message, fields: error.fields, stamp: Date.now() };
    console.error("Action failed:", error instanceof Error ? error.message : "unknown");
    return { error: "কাজটি শেষ হয়নি। আবার চেষ্টা করুন।", stamp: Date.now() };
  }
}

/** For pages: a record that is absent or not yours looks the same. */
export async function orMissing<T>(load: Promise<T>): Promise<T> {
  try {
    return await load;
  } catch (error) {
    if (error instanceof Refusal && error.status === 404) missing();
    throw error;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Collects every problem in one pass, so people fix a form once. */
export class Reader {
  private problems: Record<string, string> = {};
  constructor(private data: FormData) {}
  private raw(name: string) { const v = this.data.get(name); return typeof v === "string" ? v.trim() : ""; }
  fail(name: string, message: string) { this.problems[name] ??= message; }
  requestId() { const v = this.raw("requestId"); return isId(v) ? v : randomUUID(); }
  id(name: string) { const v = this.raw(name); if (!isId(v)) throw new Refusal(404, "এই তথ্যটি পাওয়া যায়নি বা আপনার জন্য খোলা নয়।"); return v; }
  optionalId(name: string) { return this.raw(name) ? this.id(name) : undefined; }
  on(name: string) { return this.raw(name) === "yes"; }
  text(name: string, message: string, max = 300) {
    const v = this.raw(name);
    if (!v) this.fail(name, message);
    else if (v.length > max) this.fail(name, "লেখাটি ছোট করুন");
    return v;
  }
  note(name: string, max = 300) { const v = this.raw(name); if (v.length > max) this.fail(name, "লেখাটি ছোট করুন"); return v; }
  one<K extends string>(name: string, options: Record<K, unknown>, message: string): K {
    const v = this.raw(name);
    if (!Object.hasOwn(options, v)) this.fail(name, message);
    return v as K;
  }
  maybe<K extends string>(name: string, options: Record<K, unknown>): K | undefined {
    const v = this.raw(name);
    return Object.hasOwn(options, v) ? (v as K) : undefined;
  }
  many<K extends string>(name: string, options: Record<K, unknown>): K[] {
    return [...new Set(this.data.getAll(name).filter((v): v is K => typeof v === "string" && Object.hasOwn(options, v)))];
  }
  whole(name: string, min: number, max: number, message: string): number {
    const n = parseWhole(this.raw(name));
    if (n === null || n < min || n > max) { this.fail(name, message); return min; }
    return n;
  }
  maybeWhole(name: string, message: string): number | null {
    if (!this.raw(name)) return null;
    return this.whole(name, 0, 9_999_999, message);
  }
  day(name: string, message: string) { const v = this.raw(name); if (!isDay(v)) this.fail(name, message); return v; }
  time(name: string, message: string): Date {
    const v = fromDhakaInput(this.raw(name));
    if (!v) this.fail(name, message);
    return v ?? new Date(0);
  }
  check() {
    if (Object.keys(this.problems).length) throw new Refusal(422, "নিচের তথ্যগুলো ঠিক করুন।", this.problems);
  }
}
