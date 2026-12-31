import type { ReactNode } from "react";

/**
 * The places a family is trying to reach, each with a ramp, an open door and the yellow tactile path. They are rendered in Blender for this
 * project from photographed materials and skies. The picture itself is chosen in globals.css, because day and night use different ones.
 */
export type Place = "school" | "care" | "exam" | "books" | "desk";
const PLACE_CLASS: Record<Place, string> = { school: "place-school", care: "place-care", exam: "place-exam", books: "place-books", desk: "place-desk" };

type Props = { place: Place; children?: ReactNode; className?: string };

/** Full width, behind a page title or above the footer. */
export function Landscape({ place, children }: Props) {
  return <div aria-hidden className={`scenery ${PLACE_CLASS[place]}`}>{children}</div>;
}
/** For cards. People stand in front of the building. */
export function Postcard({ place, children, className = "" }: Props) {
  return <span aria-hidden className={`scenery postcard ${PLACE_CLASS[place]} ${className}`}>{children}</span>;
}
/** Fills the side of a page whose own content is one column. */
export function SideView({ place, children }: Props) {
  return <div aria-hidden className={`scenery side-view ${PLACE_CLASS[place]}`}>{children}</div>;
}
