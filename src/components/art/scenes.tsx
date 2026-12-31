import type { Kind } from "@/domain/options";
import { Banana, Birds, Boat, House, LilyPad, Palm, Person, Reeds, SKIN, School, Shapla, Sun, TreeLine, WheelchairKid } from "./parts";

const GREEN = "#1d7a6c", NAVY = "#1b4560", GOLD = "#edaa42", BRICK = "#c65f38", ROSE = "#c9566d", CREAM = "#f9f1de";

/** Children on their way to a riverside school. */
export function HeroScene({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden focusable="false">
      <rect width="1440" height="640" fill="var(--a-sky)" />
      <Sun x={1010} y={215} r={62} /><Birds x={640} y={96} s={1.5} /><Birds x={1240} y={120} s={1.2} />
      <TreeLine y={352} w={1440} fill="var(--a-far)" />
      <rect y="380" width="1440" height="120" fill="var(--a-water)" />
      <g stroke="var(--a-glint)" strokeWidth="3" strokeLinecap="round"><path d="M880 400h250M940 414h130M560 404h70M600 440h120M1290 420h90M430 428h46M960 458h170" /></g>
      <Boat x={690} y={424} s={0.86}><Person x={58} y={-26} s={0.8} skin={SKIN.c} shirt={CREAM} lower={BRICK} hair="cap" hairColor="#f1e3c4" arms={[[[-14, -14], [18, -12]], [[20, -18], [26, -6]]]}><path d="M24-60L38 44" stroke="#7b5b3a" strokeWidth="4" /></Person></Boat>
      <path d="M0 402C160 380 300 396 420 440C520 474 600 486 760 482C980 476 1130 446 1440 430V640H0z" fill="var(--a-land)" />
      <path d="M0 470C200 452 380 500 620 520C900 540 1180 500 1440 505V640H0z" fill="var(--a-mid2)" />
      <Banana x={905} y={474} s={1.1} /><Palm x={1385} y={472} s={1.5} /><Palm x={1328} y={462} s={1.14} flip /><House x={1010} y={468} s={0.95} />
      <School x={1180} y={478} s={1.22} />
      <path d="M1185 480C1180 520 1000 520 900 552C820 578 800 610 790 640H1010C1020 600 1080 572 1170 548C1250 526 1260 500 1215 478z" fill="var(--a-path)" />
      <Person x={1146} y={500} s={0.8} skin={SKIN.b} shirt={ROSE} hair="bun" lower={NAVY} dress arms={[[[-19, -15], [-17, 2]], [[20, -36], [26, -52]]]} />
      <WheelchairKid x={905} y={548} s={1.24} skin={SKIN.a} shirt={CREAM} lower={NAVY} />
      <Person x={1000} y={541} s={1.16} skin={SKIN.d} shirt={GREEN} dress sash hair="braids" arms={[[[-22, -20], [-9, -31]], [[20, -20], [10, -36]]]} legs={[[[-6, 20], [-10, 40]], [[7, 20], [10, 40]]]} />
      <Person x={1062} y={546} s={1.16} skin={SKIN.c} shirt={CREAM} lower={NAVY} arms={[[[-20, -22], [-14, -40]], [[21, -18], [27, -34]]]} />
      <Person x={790} y={546} s={1.24} skin={SKIN.b} shirt={GREEN} dress sash hair="scarf" hairColor="#f4efe2" dark arms={[[[-17, -14], [-10, 0]], [[20, -16], [30, -5]]]}><path d="M30-6L52 43" stroke="#fff" strokeWidth="3" /><path d="M46 30L52 43" stroke="#d8412f" strokeWidth="3.500" /></Person>
      <path d="M0 640V560C120 540 240 566 380 590C560 620 720 612 860 640z" fill="var(--a-water2)" /><path d="M960 640C1100 606 1290 596 1440 610V640z" fill="var(--a-front)" />
      <LilyPad x={90} y={604} s={1.5} /><LilyPad x={250} y={618} s={1.3} flip /><LilyPad x={420} y={622} s={1.1} /><LilyPad x={560} y={630} />
      <Shapla x={130} y={592} s={1.5} pink /><Shapla x={300} y={606} s={1.25} /><Shapla x={484} y={618} s={1} pink />
      <Reeds x={-6} y={646} s={1.4} /><Reeds x={1330} y={640} s={1.3} n={10} /><Reeds x={1140} y={644} n={5} />
    </svg>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden focusable="false"><rect width="400" height="220" fill="var(--a-sky)" />{children}</svg>;
}
const Wall = () => <><rect width="400" height="220" fill="var(--a-room)" /><rect y="172" width="400" height="48" fill="var(--a-floor)" /></>;
const Window = ({ x }: { x: number }) => (
  <g><svg x={x} y={26} width={96} height={74} viewBox="0 0 96 74"><rect width="96" height="74" fill="var(--a-sky)" /><circle cx="66" cy="26" r="12" fill="var(--a-sun)" /><path d="M0 52Q30 42 96 54V74H0z" fill="var(--a-mid)" /><path d="M0 63Q50 56 96 66V74H0z" fill="var(--a-water)" /></svg>
    <path d={`M${x} 26h96v74h-96zM${x + 32} 26v74M${x + 64} 26v74`} fill="none" stroke="#8a5a38" strokeWidth="5" /></g>
);

/** Class under a tree: the teacher shows picture cards. */
function Education() {
  return (
    <Frame><Sun x={320} y={56} r={24} /><TreeLine y={112} w={400} fill="var(--a-far)" /><rect y="132" width="400" height="90" fill="var(--a-land)" /><School x={294} y={142} s={0.62} />
      <path d="M0 172C120 150 260 160 400 172V220H0z" fill="var(--a-mid2)" /><path d="M20 220C34 150 26 100 34 60h24c2 50 4 100 18 160z" fill="#7b4a2c" /><g fill="var(--a-near)"><circle cx="20" cy="38" r="42" /><circle cx="78" cy="30" r="44" /><circle cx="46" cy="6" r="44" /></g>
      <Person x={122} y={158} s={1.1} skin={SKIN.b} shirt={BRICK} dress hair="bun" arms={[[[-19, -15], [-14, 2]], [[22, -24], [34, -36]]]}><rect x="28" y="-62" width="30" height="26" rx="3" fill="#fff" stroke="none" /><circle cx="43" cy="-51" r="6" fill={GOLD} stroke="none" /><path d="M34-40h18" stroke={GREEN} strokeWidth="3" /></Person>
      <WheelchairKid x={222} y={164} s={0.96} flip skin={SKIN.a} shirt={CREAM} lower={NAVY} />
      <Person x={278} y={188} s={0.96} flip skin={SKIN.d} shirt={GREEN} dress sash hair="braids" legs={[[[10, 10], [-8, 16]], [[16, 10], [2, 18]]]} arms={[[[-16, -16], [0, -8]], [[20, -32], [22, -50]]]} />
      <Person x={334} y={190} s={0.96} flip skin={SKIN.c} shirt={CREAM} lower={NAVY} legs={[[[10, 10], [-8, 16]], [[16, 10], [2, 18]]]} arms={[[[-16, -16], [4, -8]], [[18, -16], [8, -6]]]} />
    </Frame>
  );
}

/** Practising steps between two bars, with an adult close by. */
function Therapy() {
  return (
    <Frame><Wall /><Window x={36} /><Window x={268} /><path d="M160 34h80v52h-80z" fill="#fff" /><circle cx="180" cy="54" r="8" fill={GOLD} /><circle cx="201" cy="54" r="8" fill={GREEN} /><circle cx="222" cy="54" r="8" fill={ROSE} /><path d="M172 73h58" stroke={NAVY} strokeWidth="4" strokeLinecap="round" />
      <path d="M90 134H330" stroke="#a0683d" strokeWidth="7" strokeLinecap="round" /><path d="M104 134V186M316 134V186" stroke="#7b4a2c" strokeWidth="6" />
      <Person x={282} y={152} s={1.2} flip skin={SKIN.b} shirt={GREEN} lower={NAVY} hair="scarf" hairColor="#f0dfbd" arms={[[[-16, -16], [-4, -6]], [[24, -24], [42, -26]]]} />
      <Person x={184} y={150} s={1.1} skin={SKIN.a} shirt={GOLD} lower={NAVY} look={5} arms={[[[-20, -20], [-24, -10]], [[18, -20], [27, -10]]]} legs={[[[-6, 18], [-14, 36]], [[12, 16], [14, 36]]]}><path d="M9 16l8 1M10 27l8 0" stroke="#dfe9e4" strokeWidth="4" /></Person>
      <path d="M78 146H342" stroke="#c98a55" strokeWidth="7" strokeLinecap="round" /><path d="M92 146V204M330 146V204" stroke="#8a5a38" strokeWidth="6" />
    </Frame>
  );
}

/** A working child swaps the sack for a school bag, at a city riverside. */
function Reentry() {
  return (
    <Frame><Sun x={82} y={66} r={26} />
      <g fill="var(--a-far)">{[[0, 74, 44], [40, 54, 38], [84, 88, 50], [138, 62, 40], [182, 80, 46], [232, 48, 40], [276, 76, 54], [334, 58, 70]].map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height="110" />)}</g>
      <g fill="var(--a-glint)">{[14, 54, 100, 152, 196, 246, 294, 356].flatMap((x, i) => [92, 108].map((y) => <rect key={`${x}${y}`} x={x} y={y + (i % 2) * 5} width="8" height="7" />))}</g>
      <rect y="138" width="400" height="90" fill="var(--a-path)" /><path d="M0 138h400v7H0z" fill="var(--a-mid)" />
      <g transform="translate(292 184)"><path d="M-40-66h78v52h-78z" fill={GREEN} /><path d="M-48-66h94l-9-18h-76z" fill={BRICK} /><path d="M-40-84v18M-20-84v18M0-84v18M20-84v18" stroke="#fff" strokeWidth="5" /><path d="M-30-54h26v30h-26z" fill={CREAM} /><path d="M-26-46h18M-26-38h18M-26-30h11" stroke={NAVY} strokeWidth="2.600" /><path d="M6-54h24v40H6z" fill="#12463f" /><circle cx="-24" r="13" cy="-4" fill="#22343d" /><circle cx="24" r="13" cy="-4" fill="#22343d" /><circle cx="-24" r="5" cy="-4" fill={GOLD} /><circle cx="24" r="5" cy="-4" fill={GOLD} /></g>
      <Person x={226} y={164} s={1.1} flip skin={SKIN.b} shirt={ROSE} dress hair="bun" arms={[[[-16, -15], [-10, 2]], [[22, -24], [38, -22]]]} />
      <Person x={146} y={168} s={1.06} skin={SKIN.c} shirt={GOLD} lower="#6a4a3a" shoe={SKIN.c} arms={[[[-18, -18], [-8, -30]], [[22, -22], [36, -28]]]} legs={[[[-10, 18], [-16, 36]], [[9, 18], [14, 38]]]}><path d="M-13-32q-16 2-14 20q1 14 15 12z" fill={GREEN} stroke="none" /><path d="M-10-33L-8-10" stroke="#0e4c43" strokeWidth="4" /></Person>
      <Person x={64} y={172} s={0.92} skin={SKIN.a} shirt={GREEN} lower={NAVY} shoe={SKIN.a} hair="braids" arms={[[[-18, -15], [-14, 2]], [[20, -32], [24, -50]]]} />
    </Frame>
  );
}

/** Fingers on a braille page, seen from above. */
function Materials() {
  const dots = [0, 1, 2, 3, 4, 5, 6].flatMap((c) => [0, 1, 2, 3].flatMap((r) => [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]].filter((_, i) => (c * 5 + r * 3 + i * 7) % 5 < 3).map(([a, b]) => [c * 19 + a! * 6, r * 25 + b! * 6])));
  return (
    <Frame><rect width="400" height="220" fill="var(--a-floor)" /><g stroke="var(--a-path)" strokeWidth="3"><path d="M0 40h400M0 98h400M0 158h400" /></g>
      <g transform="translate(200 108) rotate(-3)"><path d="M-158-76H158V80H-158z" fill={GREEN} /><path d="M-150-72Q-70-86 0-68Q70-86 150-72V72Q70 58 0 76Q-70 58-150 72z" fill="#fffaf0" /><path d="M0-68V76" stroke="#d9cdb3" strokeWidth="3" />
        <g fill="#8d9a97">{dots.map(([x, y]) => <g key={`${x}-${y}`}><circle cx={-140 + x!} cy={-56 + y!} r="2.100" /><circle cx={16 + x!} cy={-56 + y!} r="2.100" /></g>)}</g></g>
      {[false, true].map((f) => (
        <g key={String(f)} transform={`translate(${f ? 276 : 122} 230) scale(${f ? -1 : 1} 1)`}><path d="M-46 0C-40-40-18-58 0-70L34-52C28-34 24-14 26 0z" fill={f ? GOLD : ROSE} />
          <g stroke={f ? SKIN.c : SKIN.d} strokeWidth="12" strokeLinecap="round" fill="none"><path d="M18-68L28-108M29-66L42-104M38-60L55-92M4-70L6-92" /></g><path d="M-3-66Q8-84 28-78Q48-70 40-52Q28-42 14-50z" fill={f ? SKIN.c : SKIN.d} /></g>
      ))}
      <Shapla x={360} y={44} s={0.9} pink />
    </Frame>
  );
}

/** A family and a counsellor go over school costs. */
function FeeHelp() {
  return (
    <Frame><Sun x={70} y={50} r={24} /><TreeLine y={102} w={400} fill="var(--a-far)" /><rect y="122" width="400" height="100" fill="var(--a-land)" /><Palm x={26} y={160} s={0.95} /><Banana x={372} y={156} s={1.05} />
      <House x={200} y={150} s={1.9} /><path d="M0 164C120 154 280 154 400 166V220H0z" fill="var(--a-path)" />
      <Person x={112} y={172} s={1.12} skin={SKIN.c} shirt={ROSE} dress hair="scarf" hairColor="#a63f57" arms={[[[-17, -14], [-6, -2]], [[20, -18], [36, -12]]]} />
      <Person x={66} y={184} s={0.82} skin={SKIN.a} shirt={CREAM} lower={NAVY} arms={[[[-18, -15], [-14, 2]], [[18, -15], [24, -6]]]} />
      <Person x={288} y={170} s={1.14} flip skin={SKIN.b} shirt={GREEN} lower={NAVY} arms={[[[-16, -15], [2, -8]], [[22, -18], [38, -14]]]} />
      <g><path d="M148 164h106v8H148z" fill="#8a5a38" /><path d="M158 172v32M244 172v32" stroke="#7b4a2c" strokeWidth="6" /><rect x="156" y="152" width="34" height="6" fill={BRICK} /><rect x="159" y="146" width="30" height="6" fill={CREAM} /><rect x="154" y="158" width="38" height="6" fill={NAVY} /><path d="M206 164v-17h26v17z" fill={GOLD} /><path d="M204 147h30" stroke="#b9702e" strokeWidth="4" /><path d="M214 151h10" stroke="#7b4a2c" strokeWidth="2.600" /></g>
    </Frame>
  );
}

/** One student speaks the answer, the other writes it down. */
function Scribe() {
  return (
    <Frame><Wall /><Window x={30} /><rect x="160" y="26" width="132" height="66" fill="#1f4d46" stroke="#8a5a38" strokeWidth="5" /><path d="M180 48h64M180 62h88M180 76h40" stroke="#dff1eb" strokeWidth="3.500" strokeLinecap="round" /><circle cx="342" cy="54" r="22" fill="#fffaf0" stroke="#8a5a38" strokeWidth="5" /><path d="M342 40v14l9 6" stroke={NAVY} strokeWidth="3.500" fill="none" strokeLinecap="round" />
      <Person x={138} y={154} s={1.36} skin={SKIN.d} shirt={GREEN} sash hair="braids" dark look={6} arms={[[[-16, -14], [2, -7]], [[20, -24], [26, -40]]]} />
      <path d="M176 92q9-6 8-15M186 98q14-9 12-25" stroke={GOLD} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Person x={262} y={154} s={1.36} flip skin={SKIN.a} shirt={CREAM} look={9} arms={[[[-16, -14], [4, -6]], [[20, -16], [21, -4]]]}><path d="M22-2L29-17" stroke={BRICK} strokeWidth="3.500" /></Person>
      <path d="M80 152H322L336 168H66z" fill="#b97a48" /><path d="M66 168h270v9H66z" fill="#8a5a38" /><path d="M84 177v43M318 177v43" stroke="#7b4a2c" strokeWidth="9" /><path d="M204 154h46l5 10h-54z" fill="#fff" /><path d="M210 158h30" stroke="#8d9a97" strokeWidth="1.800" />
    </Frame>
  );
}

export const KIND_SCENES: Record<Kind, () => React.ReactElement> = { education: Education, therapy: Therapy, reentry: Reentry, materials: Materials, fee_help: FeeHelp, scribe: Scribe };

/** A stitched line, after nakshi kantha embroidery. */
export function Stitch({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 24" className={`h-6 w-60 max-w-full ${className}`} aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeWidth="2.400">
      <path d="M0 12H92M148 12H240" stroke="var(--color-teal)" strokeDasharray="9 6" /><path d="M4 18H88M152 18H236" stroke="var(--color-amber)" strokeDasharray="5 8" />
      <g transform="translate(120 21) scale(.6)"><Shapla x={0} y={0} pink /></g>
    </svg>
  );
}
