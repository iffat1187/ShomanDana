"use client";
import { Bell, BellOff, Bookmark, BookmarkCheck, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { openNow, type ServiceFacts } from "@/domain/match";
import { alertMe, save } from "@/server/actions/saved";
import type { FormState } from "./form";

type Mine = { saved: boolean; alert: boolean };

/** Saving is a private bookmark. Seat news is a second, separate choice. */
export function SaveButton({ service, guest, start, lang = "bn" }: { service: ServiceFacts; guest: boolean; start: boolean | undefined; lang?: "bn" | "en" }) {
  const router = useRouter();
  const [changed, setChanged] = useState<Mine | null>(null);
  const [said, setSaid] = useState<FormState>(null);
  const [pending, begin] = useTransition();
  const mine = changed ?? { saved: start !== undefined, alert: start === true };
  const en = lang === "en";
  const run = (action: typeof save, on: boolean, next: Mine) => begin(async () => {
    const data = new FormData();
    data.set("serviceId", service.id); data.set("on", on ? "yes" : "no");
    try {
      const reply = await action(null, data);
      setSaid(reply);
      if (reply?.ok) setChanged(next);
    } catch { setSaid({ error: "সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।" }); }
  });
  const press = () => {
    if (guest) router.push(`/login?next=${encodeURIComponent(`/services/${service.id}?save=1`)}`);
    else run(save, !mine.saved, { saved: !mine.saved, alert: false });
  };
  const waiting = !openNow(service, new Date());
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-line grow" disabled={pending} onClick={press}>
          {pending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : mine.saved ? <BookmarkCheck aria-hidden className="size-5" /> : <Bookmark aria-hidden className="size-5" />}
          {mine.saved ? (en ? "Remove from saved" : "সংরক্ষণ থেকে সরান") : en ? "Save service" : "সেবা সংরক্ষণ করুন"}<span className="sr-only">: {service.title}</span>
        </button>
        {mine.saved && (waiting || mine.alert) && (
          <button type="button" className="btn btn-line grow" disabled={pending} onClick={() => run(alertMe, !mine.alert, { saved: true, alert: !mine.alert })}>
            {mine.alert ? <BellOff aria-hidden className="size-5" /> : <Bell aria-hidden className="size-5" />}{mine.alert ? (en ? "Stop seat news" : "আসনের খবর বন্ধ করুন") : en ? "Tell me when a seat opens" : "আসন খালি হলে জানাবেন"}<span className="sr-only">: {service.title}</span>
          </button>
        )}
      </div>
      <p role="status" className="text-[.93rem] font-semibold text-soft empty:hidden">{said?.ok}</p>
      <p role="alert" className="text-[.93rem] font-semibold text-rust empty:hidden">{said?.error}</p>
    </div>
  );
}
