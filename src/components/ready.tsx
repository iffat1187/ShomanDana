import { Badge, type Tone } from "@/components/ui";
import { READY, type Ready } from "@/domain/day";

const TONES: Record<Ready, Tone> = { none: "plain", nobody: "bad", risk: "warn", ready: "good" };
export const ReadyBadge = ({ p }: { p: { state: Ready } }) => <Badge tone={TONES[p.state]}>{READY[p.state]}</Badge>;
