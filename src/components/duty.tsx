import { Badge, Facts, type Tone } from "@/components/ui";
import { finishOf } from "@/domain/exam";
import { showDay, showTime, toBangla } from "@/domain/format";
import { LANGUAGES } from "@/domain/options";
import { BOOKING_STATES, PAIR_ROLES, type BookingState } from "@/domain/pairing";
import type { Booking } from "@/server/scribes";

const TONES: Record<BookingState, Tone> = { invited: "warn", accepted: "warn", approved: "good", declined: "bad", refused: "bad", withdrawn: "bad", ended: "plain" };
export const BookingBadge = ({ state }: { state: BookingState }) => <Badge tone={TONES[state]}>{BOOKING_STATES[state]}</Badge>;

/** The whole shift: arrival to finish, with approved extra time. */
export function DutyFacts({ b }: { b: Booking }) {
  return <Facts rows={[["দায়িত্ব", PAIR_ROLES[b.role]], ["দিন", showDay(b.reportAt)], ["পুরো সময়", `${showTime(b.reportAt)} থেকে ${showTime(finishOf(b))}${b.extra ? `, বাড়তি ${toBangla(b.extra)} মিনিটসহ` : ""}`], ["জায়গা", `${b.centre}, ${b.place}${b.meeting ? `, ${b.meeting}` : ""}`], ["লেখার ভাষা", LANGUAGES[b.language]]]} />;
}
