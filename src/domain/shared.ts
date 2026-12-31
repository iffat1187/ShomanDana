import type { Kind, SharedField } from "./options";

/** The exact list a family reviews before sending. Nothing else leaves the case. */
export function sharedFields(kind: Kind, hasScribe: boolean): SharedField[] {
  return kind === "scribe"
    ? ["age_band", "needs", "exam_on", "writing_language", "student_level", ...(hasScribe ? ["scribe" as const] : [])]
    : ["age_band", "needs"];
}
