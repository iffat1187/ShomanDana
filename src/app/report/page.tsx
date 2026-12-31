import type { Metadata } from "next";
import { SelectField, TextArea } from "@/components/fields";
import { ActionForm } from "@/components/form";
import { Beside, Badge, Notice, PageHead } from "@/components/ui";
import { showDayTime } from "@/domain/format";
import { INCIDENTS, INCIDENT_STATES } from "@/domain/options";
import { complain } from "@/server/actions/support";
import { pageActor } from "@/server/auth";
import { getDb } from "@/server/db";
import { myIncidents } from "@/server/support";

export const metadata: Metadata = { title: "সমস্যা জানান" };

export default async function Report() {
  const actor = await pageActor("/report", "family");
  const mine = await myIncidents(await getDb(), actor);
  return (
    <div className="wrap py-9">
      <PageHead who="talk" title="গোপনে সমস্যা জানান">আপনার লেখা যাবে শুধু একজন সুরক্ষা কর্মকর্তার কাছে। প্রতিষ্ঠান, সমাজকর্মী বা অন্য পরিবার দেখতে পাবে না।</PageHead>
      <Beside who="family">
      <div className="grid gap-6">
        <Notice tone="warn" title="শিশু এখন বিপদে আছে?"><p><a className="link" href="tel:999">৯৯৯</a> বা শিশু সহায়তা <a className="link" href="tel:1098">১০৯৮</a> নম্বরে ফোন করুন। এই পেজটি নমুনা, এটি জরুরি সাহায্য পাঠায় না।</p></Notice>
        <section className="card"><ActionForm action={complain} submit="গোপনে পাঠান" resetOnOk>
          <SelectField label="কী ঘটেছে" name="kind" empty="বেছে নিন" options={INCIDENTS} />
          <TextArea label="সংক্ষেপে লিখুন" name="detail" hint="শিশুর নাম বা ফোন নম্বর লিখবেন না" />
          <label className="chip justify-self-start"><input type="checkbox" name="urgent" value="yes" />আজই দেখা দরকার</label>
        </ActionForm></section>
        {mine.length > 0 && <section><h2 className="mb-3">আপনার জানানো সমস্যা</h2><ul className="grid gap-2">{mine.map((i) => (
          <li key={i.id} className="card flex flex-wrap items-center justify-between gap-2 !py-3.5"><span><strong>{INCIDENTS[i.kind]}</strong><br /><span className="text-[.93rem] text-soft">{showDayTime(i.at)}</span></span><Badge tone={i.state === "resolved" ? "good" : "warn"}>{INCIDENT_STATES[i.state]}</Badge></li>
        ))}</ul></section>}
      </div>
      </Beside>
    </div>
  );
}
