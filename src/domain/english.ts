import type { Area, Kind, Need, Period } from "./options";

/** English labels for the public service finder. Records themselves stay in Bangla. */
export const EN_KINDS: Record<Kind, string> = {
  education: "School and learning", therapy: "Therapy and rehab", reentry: "Return to school",
  materials: "Books and materials", fee_help: "Help with fees", scribe: "Exam scribe",
};
export const EN_NEEDS: Record<Need, string> = {
  picture: "Picture communication", sign: "Bangla sign language", braille: "Braille",
  step_free: "Step-free entrance", flexible: "Flexible hours", simple: "Simple, slower lessons",
};
export const EN_AREAS: Record<Area, string> = { savar: "Savar", ashulia: "Ashulia", dhamrai: "Dhamrai", mirpur: "Mirpur" };
export const EN_PERIODS: Record<Period, string> = { month: "a month", once: "one time" };
