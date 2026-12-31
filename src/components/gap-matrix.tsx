import { toBangla } from "@/domain/format";
import { LEVELS, SMALL_GROUP, gapCell, type GapCell, type GapRow } from "@/domain/gaps";
import { AREAS, KINDS, keysOf } from "@/domain/options";

const SHADE = ["bg-mint", "bg-rust/10", "bg-rust/20", "bg-rust/35"] as const;
const FEW = "তথ্য অপর্যাপ্ত";

function Value({ c }: { c: GapCell }) {
  return <><strong className="block">{toBangla(c.waiting)}টি নিশ্চিত হয়নি</strong>{toBangla(c.cases)}টি অনুরোধের {toBangla(c.percent)}%<span className="block">{LEVELS[c.level]}</span></>;
}

/** Takes only groups that already passed the small-group rule. Nothing hidden reaches this component. */
export function GapMatrix({ shown }: { shown: GapRow[] }) {
  const areas = keysOf(AREAS), kinds = keysOf(KINDS);
  return (
    <div className="card grid grid-cols-[minmax(0,1fr)] gap-5">
      {!shown.length && <p>দেখানোর মতো বড় দল এখনো নেই।</p>}
      <div className="relative hidden overflow-x-auto md:block" role="region" aria-label="এলাকা ও সেবার ছক" tabIndex={0}>
        <table className="table"><caption className="sr-only">এলাকা ও সেবা অনুযায়ী কত অনুরোধে সেবা শুরু নিশ্চিত হয়নি</caption>
          <thead><tr><th scope="col">এলাকা</th>{kinds.map((k) => <th key={k} scope="col">{KINDS[k].label}</th>)}</tr></thead>
          <tbody>{areas.map((a) => <tr key={a}><th scope="row">{AREAS[a]}</th>{kinds.map((k) => { const c = gapCell(shown, a, k); return <td key={k} className={c ? SHADE[c.level] : "text-soft"}>{c ? <Value c={c} /> : FEW}</td>; })}</tr>)}</tbody></table>
      </div>
      <ul className="grid gap-5 md:hidden">
        {areas.map((a) => {
          const few = kinds.filter((k) => !gapCell(shown, a, k));
          return (
            <li key={a} className="grid gap-2"><h3>{AREAS[a]}</h3>
              {few.length < kinds.length && <ul className="grid gap-2">{kinds.map((k) => { const c = gapCell(shown, a, k); return c && <li key={k} className={`rounded-xl p-3 ${SHADE[c.level]}`}><p className="font-bold">{KINDS[k].label}</p><Value c={c} /></li>; })}</ul>}
              <p className="text-soft">{few.length === kinds.length ? `সব সেবায় ${FEW}` : `${FEW}: ${few.map((k) => KINDS[k].label).join(", ")}`}</p></li>
          );
        })}
      </ul>
      <div className="grid gap-2 border-t border-line pt-4 text-[.93rem]">
        <p className="font-semibold">রঙের মানে</p>
        <ul className="flex flex-wrap gap-2">{[`${LEVELS[0]}, ০%`, `${LEVELS[1]}, তিন ভাগের এক ভাগ পর্যন্ত`, `${LEVELS[2]}, তিন ভাগের দুই ভাগ পর্যন্ত`, `${LEVELS[3]}, তার চেয়েও বেশি`].map((t, i) => <li key={t} className={`rounded-lg px-3 py-1.5 ${SHADE[i]}`}>{t}</li>)}</ul>
        <p className="text-soft">“{FEW}” মানে দলটিতে {toBangla(SMALL_GROUP)}টির কম অনুরোধ বা কোনো অনুরোধ নেই। কাউকে চেনা যেন না যায়, তাই কোনটি তা বলা হয় না। দরকার হলে কাছের একটি বড় দলও আড়াল থাকে, যাতে মোট থেকে বিয়োগ করে বের করা না যায়।</p>
      </div>
    </div>
  );
}
