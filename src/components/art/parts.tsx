import type { ReactNode } from "react";

/** Original flat drawings. Sky, water and land follow the light or dark theme through CSS variables. */

type At = { x: number; y: number; s?: number; flip?: boolean };
const place = ({ x, y, s = 1, flip }: At) => `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;

export const SKIN = { a: "#8d5a3b", b: "#a86f48", c: "#74452c", d: "#bd8459" };

export function Sun({ x, y, r = 40 }: { x: number; y: number; r?: number }) {
  return <g fill="var(--a-sun)"><circle cx={x} cy={y} r={r * 1.7} opacity=".18" /><circle cx={x} cy={y} r={r * 1.33} opacity=".28" /><circle cx={x} cy={y} r={r} /></g>;
}

export function Birds({ x, y, s = 1 }: At) {
  return <path transform={place({ x, y, s })} d="M0 0q5-6 9 0q4-6 9 0M26-10q4-5 7 0q3-5 7 0M22 8q3-4 6 0q3-4 6 0" fill="none" stroke="var(--a-far2)" strokeWidth="2.2" strokeLinecap="round" />;
}

/** A coconut palm with a leaning trunk. */
export function Palm({ tone = "var(--a-near)", ...at }: At & { tone?: string }) {
  const leaf = (a: number, l: number) => <path key={a} transform={`rotate(${a})`} d={`M0 0Q${l * 0.5} ${-l * 0.36} ${l} ${l * 0.12}Q${l * 0.52} ${-l * 0.12} 0 5z`} />;
  return (
    <g transform={place(at)} fill={tone}>
      <path d="M-5 0Q2-60 14-118L21-116Q11-58 6 0z" />
      <g transform="translate(17 -118)">{[-150, -118, -78, -38, -8, 24, 160, 196].map((a, i) => leaf(a, 46 + (i % 3) * 7))}<circle cx="-4" cy="6" r="5" fill="#b9702e" /><circle cx="6" cy="8" r="5" fill="#a35f22" /></g>
    </g>
  );
}

/** Banana plant, common beside village homes. */
export function Banana({ tone = "var(--a-mid)", ...at }: At & { tone?: string }) {
  return (
    <g transform={place(at)}>
      <path d="M-5 0C-4-18-3-30 0-44L6-44C6-28 7-14 8 0z" fill="var(--a-near)" />
      {[[-62, 52], [-28, 62], [8, 64], [44, 50], [-92, 40]].map(([a, l]) => (
        <g key={a} transform={`translate(2 -42) rotate(${a})`}><path d={`M0 0C-13 ${-l! * 0.4}-10 ${-l! * 0.85} 0 ${-l!}C11 ${-l! * 0.8} 12 ${-l! * 0.35} 0 0z`} fill={tone} /><path d={`M0-4V${-l! * 0.86}`} stroke="var(--a-near)" strokeWidth="1.6" /></g>
      ))}
    </g>
  );
}

export function TreeLine({ y, w, fill }: { y: number; w: number; fill: string }) {
  const n = Math.ceil(w / 46);
  return <g fill={fill}><rect x="-5" y={y} width={w + 10} height="40" />{Array.from({ length: n + 1 }, (_, i) => <ellipse key={i} cx={i * 46} cy={y + 4} rx={30 + (i * 7) % 13} ry={13 + (i * 11) % 15} />)}</g>;
}

/** Village house with a corrugated tin roof and a veranda. */
export function House({ wall = "#f3d9a4", roof = "#b5532c", ...at }: At & { wall?: string; roof?: string }) {
  return (
    <g transform={place(at)}>
      <rect x="-40" y="-34" width="80" height="34" fill={wall} /><rect x="-9" y="-25" width="17" height="25" fill="#5b3524" />
      <rect x="-32" y="-24" width="14" height="13" fill="#2b5d66" /><rect x="17" y="-24" width="14" height="13" fill="#2b5d66" />
      <path d="M-50-31L-34-59H34L50-31z" fill={roof} />
      {[-32, -19, -6, 7, 20, 33].map((x) => <path key={x} d={`M${x}-32L${x * 0.74}-58`} stroke="#8c3d1f" strokeWidth="1.8" />)}
      <rect x="-46" y="-2" width="92" height="5" fill="#c58c53" />
    </g>
  );
}

/** A primary school: long, tin-roofed, with a ramp beside the steps and the national flag. */
export function School(at: At) {
  return (
    <g transform={place(at)}>
      <rect x="-112" y="-56" width="224" height="56" fill="#fbf0d3" /><rect x="-112" y="-17" width="224" height="17" fill="#e08b52" />
      <path d="M-126-53L-104-90H104L126-53z" fill="#1d7a6c" />
      {Array.from({ length: 13 }, (_, i) => -108 + i * 18).map((x) => <path key={x} d={`M${x}-54L${x * 0.85}-89`} stroke="#12594e" strokeWidth="2" />)}
      {[-92, -56, 34, 70].map((x) => <g key={x}><rect x={x} y="-45" width="24" height="22" fill="#2b5d66" /><path d={`M${x + 12}-45v22M${x}-34h24`} stroke="#fbf0d3" strokeWidth="2" /></g>)}
      <rect x="-15" y="-45" width="31" height="45" fill="#7b4427" />
      <path d="M16 0V-6H26V0L92 13H16z" fill="#cdb48a" /><path d="M24-20L90-5M24-20V-4M56-13V4M88-6V11" stroke="#7b5b3a" strokeWidth="2.6" fill="none" />
      <path d="M-134 6V-112" stroke="#7b5b3a" strokeWidth="4" /><rect x="-132" y="-111" width="46" height="28" fill="#0d6b4f" /><circle cx="-112" cy="-97" r="9" fill="#d8412f" />
    </g>
  );
}

/** Wooden boat with a woven cover. */
export function Boat({ children, ...at }: At & { children?: ReactNode }) {
  return (
    <g transform={place(at)}>
      <path d="M-34-2C-34-40 34-40 34-2z" fill="#d9883f" /><path d="M-22-2C-22-32-16-32-14-33M0-2V-31M22-2C22-32 16-32 14-33" stroke="#a85e25" strokeWidth="2.4" fill="none" />
      {children}
      <path d="M-98-16C-78 0-60 3-40 3H48C70 3 84-2 102-18C94 10 76 20 52 20H-46C-72 20-90 8-98-16z" fill="#4a2b1d" /><path d="M-84-5C-68 4-54 6-40 6H50C66 6 78 3 90-5" stroke="#edaa42" strokeWidth="2.6" fill="none" />
      <path d="M-90 26H90M-60 33H52" stroke="var(--a-glint)" strokeWidth="2.6" strokeLinecap="round" />
    </g>
  );
}

/** Shapla, the water lily and national flower. */
export function Shapla({ pink, ...at }: At & { pink?: boolean }) {
  const [out, mid, inn] = pink ? ["#d9667f", "#ea8fa1", "#f7c3cb"] : ["#dfe9e4", "#f4f8f4", "#ffffff"];
  const petal = (a: number, l: number, w: number, f: string) => <path key={`${a}${l}`} transform={`rotate(${a})`} d={`M0 0C${-w} ${-l * 0.35} ${-w * 0.8} ${-l * 0.8} 0 ${-l}C${w * 0.8} ${-l * 0.8} ${w} ${-l * 0.35} 0 0z`} fill={f} />;
  return (
    <g transform={place(at)}>
      {[-82, -56, 56, 82].map((a) => petal(a, 30, 8, out))}{[-34, 34, -12, 12].map((a) => petal(a, 34, 9, mid))}{[-22, 22, 0].map((a) => petal(a, 28, 8, inn))}
      <path d="M-9-3Q0-15 9-3Q0 4-9-3z" fill="#edaa42" />
    </g>
  );
}

export function LilyPad(at: At) {
  return <g transform={place(at)}><path d="M0 0L27-5A29 9 0 1 0 25 5z" fill="var(--a-mid)" /><path d="M0 0L-20-4M0 0L-15 6M0 0L4 8" stroke="var(--a-near)" strokeWidth="1.5" /></g>;
}

export function Reeds({ n = 7, ...at }: At & { n?: number }) {
  return (
    <g transform={place(at)} fill="var(--a-front)">
      {Array.from({ length: n }, (_, i) => { const lean = (i - n / 2) * 9, h = 46 + (i * 17) % 34; return <path key={i} d={`M${i * 9} 6Q${i * 9 + lean * 0.3} ${-h * 0.6} ${i * 9 + lean} ${-h}Q${i * 9 + lean * 0.3 + 7} ${-h * 0.5} ${i * 9 + 7} 6z`} />; })}
    </g>
  );
}

type Limb = [number, number][];
type PersonProps = At & {
  skin?: string; hair?: "short" | "braids" | "bun" | "scarf" | "cap"; hairColor?: string; shirt: string; lower?: string; dress?: boolean; sash?: boolean;
  /** Joints from the shoulder: elbow, then hand. */
  arms?: [Limb, Limb]; legs?: [Limb, Limb]; shoe?: string; look?: number; happy?: boolean; dark?: boolean; children?: ReactNode;
};
const line = (from: [number, number], joints: Limb) => `M${from.join(" ")}${joints.map((p) => `L${p.join(" ")}`).join("")}`;

/** One jointed figure, so every pose shares the same proportions. The hip is the origin. */
export function Person({
  skin = SKIN.a, hair = "short", hairColor = "#1d1a1c", shirt, lower = "#1c4a5e", dress, sash, arms = [[[-19, -15], [-17, 2]], [[19, -15], [17, 2]]],
  legs = [[[-7, 20], [-7, 40]], [[7, 20], [7, 40]]], shoe = "#3b2a25", look = 0, dark, children, ...at
}: PersonProps) {
  const arm = (side: -1 | 1, joints: Limb) => {
    const start: [number, number] = [side * 10, -30];
    const [ex, ey] = joints[0]!;
    const mid: [number, number] = [start[0] + (ex - start[0]) * 0.75, start[1] + (ey - start[1]) * 0.75];
    return <><path d={line(start, joints)} stroke={skin} strokeWidth="6.4" /><path d={line(start, [mid])} stroke={shirt} strokeWidth="9" /></>;
  };
  return (
    <g transform={place(at)} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {hair === "braids" && <path d="M-10-54Q-17-42-14-30M10-54Q17-42 14-30" stroke={hairColor} strokeWidth="5" />}
      {legs.map((l, i) => { const [x, y] = l.at(-1)!; return <g key={i}><path d={line([i ? 6 : -6, 0], l)} stroke={dress ? "#f6f1e4" : lower} strokeWidth={dress ? 7 : 10} /><path d={`M${x - 2} ${y + 3}h7`} stroke={shoe} strokeWidth="6" /></g>; })}
      <path d={dress ? "M-10-35Q0-39 10-35L13-12L19 14Q0 20-19 14L-13-12z" : "M-11-34Q0-39 11-34L12 3Q0 7-12 3z"} fill={shirt} />
      {sash && <path d="M-8-35L8-4M8-35L-8-4" stroke="#fff" strokeWidth="4.4" />}
      <path d="M0-34V-42" stroke={skin} strokeWidth="7.5" />
      <g transform={`rotate(${look} 0 -42)`}>
        {hair === "scarf" && <path d="M-15-54C-15-73 15-73 15-54C15-44 14-36 11-32Q0-27-11-32C-14-36-15-44-15-54z" fill={hairColor} />}
        {hair === "bun" && <circle cx="-11" cy="-62" r="6.5" fill={hairColor} />}
        <circle cy="-53" r="11.6" fill={skin} />
        {hair === "cap" ? <path d="M-12-56C-12-70 12-70 12-56z" fill={hairColor} />
          : hair !== "scarf" && <path d="M-12.4-51C-14-70 13-71 12.4-51C10-58 6-61 1-61C-5-61-10-58-12.4-51z" fill={hairColor} />}
        {dark ? <path d="M-8.5-54h7l1 3q-4 3-8 0zM1.500-54h7l0 3q-4 3-8 0zM-2-53h4" fill="#1a2a35" stroke="#1a2a35" strokeWidth="1.2" />
          : <path d="M-4.500-52.500v.8M4.500-52.500v.8" stroke="#2a1a14" strokeWidth="2.3" />}
        <path d="M-4-46.500Q0-43 4-46.500" stroke="#2a1a14" strokeWidth="1.5" />
      </g>
      {arm(-1, arms[0])}{arm(1, arms[1])}{children}
    </g>
  );
}

/** Rider and chair move together. The child steers it. */
export function WheelchairKid({ x, y, s = 1, flip, ...person }: At & Omit<PersonProps, "legs" | "arms">) {
  return (
    <g transform={place({ x, y, s, flip })}>
      <path d="M-20-32V3H15L24 27" fill="none" stroke="#33505c" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M-29-31H-20" stroke="#33505c" strokeWidth="4.500" strokeLinecap="round" />
      <Person x={-4} y={-3} {...person} legs={[[[14, 3], [18, 25]], [[17, 2], [22, 24]]]} arms={[[[-14, -15], [-2, -8]], [[12, -17], [6, -6]]]} />
      <circle cx="-7" cy="17" r="21" fill="none" stroke="#22343d" strokeWidth="4" /><circle cx="-7" cy="17" r="3.500" fill="#22343d" /><path d="M-7-4V38M-28 17H14M-22 2L8 32M8 2L-22 32" stroke="#6d8791" strokeWidth="1.300" />
      <circle cx="25" cy="32" r="6" fill="none" stroke="#22343d" strokeWidth="3.500" />
    </g>
  );
}
