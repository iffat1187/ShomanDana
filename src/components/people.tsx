import Image from "next/image";
import type { Kind } from "@/domain/options";
import { Postcard, type Place } from "./scenery";

/** Who appears where: the place they are heading for. All pictures are 960 by 600 with a clear background. */
const PEOPLE = {
  school: "school", therapy: "care", reentry: "school", materials: "books", fees: "desk", scribe: "exam", teacher: "desk", talk: "care", family: "school",
} as const satisfies Record<string, Place>;
export type PersonPic = keyof typeof PEOPLE;
const KIND_PIC: Record<Kind, PersonPic> = { education: "school", therapy: "therapy", reentry: "reentry", materials: "materials", fee_help: "fees", scribe: "scribe" };

export const picOf = (kind: Kind) => KIND_PIC[kind];
export const placeOf = (who: PersonPic): Place => PEOPLE[who];

export function Picture({ who }: { who: PersonPic }) {
  return <Image className="who" src={`/people/${who}.webp`} width={960} height={600} alt="" unoptimized />;
}

/** All five of them on the path. */
export function Group() {
  return <Image className="who group" src="/people/group.webp" width={1700} height={560} alt="" unoptimized />;
}

export function KindPicture({ kind, className }: { kind: Kind; className?: string }) {
  const who = KIND_PIC[kind];
  return <Postcard place={PEOPLE[who]} className={className}><Picture who={who} /></Postcard>;
}
