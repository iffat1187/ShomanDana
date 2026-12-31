import Link from "next/link";

export function EntryTabs({ id, now }: { id: string; now: "" | "/support" | "/day" }) {
  return (
    <nav aria-label="আবেদনের অংশ" className="mb-6 flex flex-wrap gap-2">
      {([["", "আবেদনের ধাপ"], ["/support", "সুবিধা ও অনুমোদন"], ["/day", "কেন্দ্র ও পরীক্ষার দিন"]] as const).map(([to, label]) => (
        <Link key={to} href={`/entries/${id}${to}`} aria-current={now === to ? "page" : undefined} className={`btn btn-small ${now === to ? "btn-main" : "btn-line"}`}>{label}</Link>
      ))}
    </nav>
  );
}
