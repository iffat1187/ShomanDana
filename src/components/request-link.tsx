"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { assess, costGap, type ServiceFacts } from "@/domain/match";
import { CostGap } from "./aid";
import { criteriaOf, draftProblem, readDraft, type Draft } from "./draft";
import { Notice } from "./ui";

/** Keep the request link hidden until this tab's search answers are available. */
export function RequestLink({ service }: { service: ServiceFacts }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setDraft(readDraft()); }, []);
  if (!draft) return null;
  const problem = draftProblem(service, draft);
  const gap = costGap(assess(service, criteriaOf(draft), new Date()));
  if (problem) return (
    <>
    <Notice tone="warn">
      <p>{problem}</p>
      <Link className="link" href={service.kind === "scribe" ? "/scribes" : "/#find"}>আবার খুঁজুন</Link>
    </Notice>
    {gap > 0 && <CostGap service={service} gap={gap} draft={draft} />}
    </>
  );
  return <Link href={`/apply/${service.id}`} className="btn btn-main">এই সেবায় অনুরোধ করুন<ArrowRight aria-hidden className="size-5" /></Link>;
}
