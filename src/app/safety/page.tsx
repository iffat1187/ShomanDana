import type { Metadata } from "next";
import { SelectField, TextArea } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Beside, Badge, Empty, Notice, PageHead } from "@/components/ui";
import { showDayTime, toBangla } from "@/domain/format";
import { INCIDENTS, INCIDENT_STATES } from "@/domain/options";
import { actOn } from "@/server/actions/support";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { assignedIncidents } from "@/server/support";

export const metadata: Metadata = { title: "সুরক্ষার অভিযোগ" };

export default async function Safety() {
  const actor = await pageActor("/safety", "safety");
  const items = await assignedIncidents(await getDb(), actor);
  const open = items.filter((i) => i.state !== "resolved").length;
  return (
    <div className="wrap py-9">
      <PageHead who="talk" title="সুরক্ষার অভিযোগ">{actor.alias} · খোলা {toBangla(open)}টি। শুধু আপনার কাছে আসা অভিযোগ এখানে দেখা যায়, অভিযোগকারীর পরিচয় ছাড়া।</PageHead>
      <Beside who="teacher">
      <div className="mb-6"><Notice tone="warn"><p>শিশু এখন বিপদে থাকলে অপেক্ষা না করে ৯৯৯ বা শিশু সহায়তা ১০৯৮-এ ফোন করুন। এই পেজ কাউকে খবর পাঠায় না।</p></Notice></div>
      {!items.length && <Empty title="আপনার কাছে কোনো অভিযোগ নেই" />}
      <div className="grid gap-5">
        {items.map((i) => (
          <article key={i.id} className="card grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2>{INCIDENTS[i.kind]}</h2>
              <span className="flex gap-2">{i.urgent && <Badge tone="bad">জরুরি</Badge>}<Badge tone={i.state === "resolved" ? "good" : i.state === "acting" ? "warn" : "plain"}>{INCIDENT_STATES[i.state]}</Badge></span></div>
            <p>{i.detail}</p><p className="text-[.93rem] text-soft">পাঠানো হয়েছে {showDayTime(i.at)}</p>
            {i.actions.length > 0 && <ol className="grid gap-2 border-s-2 border-line ps-4">{i.actions.map((a) => <li key={a.id}><p>{a.note}</p><p className="text-[.9rem] text-soft">{showDayTime(a.at)} · {INCIDENT_STATES[a.state]}</p></li>)}</ol>}
            {i.state !== "resolved" && (
              <ActionForm action={actOn} submit="পদক্ষেপ রাখুন" hidden={{ incidentId: i.id }} resetOnOk>
                <TextArea id={`n-${i.id}`} label="কী করেছেন" name="note" hint="পরিবার শুধু অবস্থা দেখবে, এই নোট নয়" />
                <SelectField id={`s-${i.id}`} label="এখন অবস্থা" name="state" options={{ acting: "কাজ চলছে", resolved: "শেষ হয়েছে" }} />
              </ActionForm>
            )}
          </article>
        ))}
      </div>
      </Beside>
    </div>
  );
}
