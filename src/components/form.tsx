"use client";
import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import { CheckCircle2, LoaderCircle, XCircle } from "lucide-react";

export type FormState = { ok?: string; error?: string; fields?: Record<string, string>; stamp?: number } | null;
export type FormAction = (state: FormState, data: FormData) => Promise<FormState>;

function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 15) | 64; b[8] = (b[8]! & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

type Props = {
  action: FormAction; submit: ReactNode; tone?: "main" | "line" | "risk" | "amber"; small?: boolean; className?: string;
  hidden?: Record<string, string | number>; children?: ReactNode; disabled?: boolean; confirm?: string; resetOnOk?: boolean;
};

/**
 * One form pattern for the whole app. A retry after a network failure reuses
 * the same request ID, so nothing is ever sent twice. Typed answers stay put
 * when the server finds a mistake.
 */
export function ActionForm({ action, submit, tone = "main", small, className, hidden, children, disabled, confirm, resetOnOk }: Props) {
  const requestId = useRef<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const safe: FormAction = async (state, data) => {
    try {
      return await action(state, data);
    } catch (error) {
      // Redirects pass through. Anything else here is a lost connection.
      if (error && typeof error === "object" && "digest" in error) throw error;
      return { error: "সংযোগে সমস্যা হয়েছে। আপনার লেখা রয়ে গেছে, আবার চেষ্টা করুন।", stamp: Date.now() };
    }
  };
  const [state, run, pending] = useActionState(safe, null);

  useEffect(() => {
    if (state?.ok) {
      requestId.current = null;
      if (resetOnOk) form.current?.reset();
    }
    const names = Object.keys(state?.fields ?? {});
    form.current?.querySelectorAll<HTMLElement>("[name]").forEach((el) => {
      const name = el.getAttribute("name")!;
      if (names.includes(name)) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    });
    if (names.length) form.current?.querySelector<HTMLElement>(`[name="${names[0]}"]`)?.focus();
  }, [state, resetOnOk]);

  return (
    <form ref={form} action={run} className={className ?? "grid gap-4"} noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (pending || disabled) return;
        const data = new FormData(e.currentTarget);
        requestId.current ??= newId();
        data.set("requestId", requestId.current);
        startTransition(() => run(data));
      }}>
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {confirm && (
        <label className="chip"><input type="checkbox" name="confirm" value="yes" />{confirm}</label>
      )}
      <div className="grid gap-3">
        <div role="alert" className="empty:hidden">
          {state?.error && (
            <div className="flex gap-2.5 rounded-xl bg-blush p-3 text-rust">
              <XCircle aria-hidden className="mt-1 size-5 shrink-0" />
              <div><p className="font-semibold">{state.error}</p>
                {state.fields && <ul className="list-disc ps-5">{Object.entries(state.fields).map(([k, v]) => <li key={k}>{v}</li>)}</ul>}
              </div>
            </div>
          )}
        </div>
        <div role="status" className="empty:hidden">
          {state?.ok && <p className="flex gap-2.5 rounded-xl bg-mint p-3 font-semibold text-teal-deep"><CheckCircle2 aria-hidden className="mt-1 size-5 shrink-0" />{state.ok}</p>}
        </div>
        <div><button className={`btn btn-${tone} ${small ? "btn-small" : ""}`} disabled={pending || disabled}>
          {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}{pending ? "অপেক্ষা করুন" : submit}
        </button></div>
      </div>
    </form>
  );
}
