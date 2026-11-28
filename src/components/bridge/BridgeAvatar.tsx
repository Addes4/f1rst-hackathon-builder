import { useId } from "react";
import type { AvatarConfig } from "@/lib/bridge/types";

// Stiliserade karaktärer. Färgerna är plattformens egna toner, inga hudtoner, och formerna saknar kön och ålder.
export const AVATAR_OPTIONS = {
  shape: ["Rundad ruta", "Cirkel", "Droppe", "Sexhörning", "Båge", "Moln"],
  palette: ["Skog och lime", "Mint och skog", "Lime och skog", "Skiffer", "Kricka", "Ockra", "Lavendelgrå", "Grafit"],
  expression: ["Glad", "Lugn", "Nyfiken", "Fokuserad", "Förnöjd", "Kantig"],
  pattern: ["Inget", "Ränder", "Prickar", "Rutor", "Vågor"],
  background: ["Off-white", "Mjuk grön", "Ljusgrå", "Dimblå", "Sand", "Skog"],
  detail: ["Ingen", "Antenn", "Grodd", "Krona", "Bågar"],
  accessory: ["Ingen", "Glasögon", "Halsduk", "Keps", "Hörlurar"],
  style: ["Fylld", "Kontur", "Duoton"],
} as const;

export type AvatarKey = keyof typeof AVATAR_OPTIONS;

const PALETTES: [string, string][] = [
  ["#173D32", "#D5ED9F"],
  ["#DDECE2", "#173D32"],
  ["#D5ED9F", "#173D32"],
  ["#3F5A73", "#CFE3F0"],
  ["#2E6F68", "#CDEBE3"],
  ["#C9A227", "#173D32"],
  ["#6E6487", "#E3DEF0"],
  ["#2B2F2D", "#D5ED9F"],
];
const BACKGROUNDS = ["#F8F9F6", "#DDECE2", "#EEF1EC", "#E5ECF2", "#F2EDDF", "#173D32"];

export const DEFAULT_AVATAR: AvatarConfig = { shape: 0, palette: 0, expression: 0, pattern: 0, background: 1, detail: 0, accessory: 0, style: 0 };

export function randomAvatar(): AvatarConfig {
  const pick = (k: AvatarKey) => Math.floor(Math.random() * AVATAR_OPTIONS[k].length);
  return { shape: pick("shape"), palette: pick("palette"), expression: pick("expression"), pattern: pick("pattern"), background: pick("background"), detail: pick("detail"), accessory: pick("accessory"), style: pick("style") };
}

function bodyPath(shape: number): string {
  switch (shape) {
    case 1:
      return "M50 30 a28 28 0 1 1 -0.01 0 Z";
    case 2:
      return "M50 26 C64 40 78 52 78 64 a28 28 0 0 1 -56 0 C22 52 36 40 50 26 Z";
    case 3:
      return "M50 28 L75 42 L75 72 L50 86 L25 72 L25 42 Z";
    case 4:
      return "M24 86 L24 56 a26 26 0 0 1 52 0 L76 86 Z";
    case 5:
      return "M30 50 a14 14 0 0 1 14 -16 a14 14 0 0 1 22 4 a13 13 0 0 1 10 22 a14 14 0 0 1 -8 24 L34 84 a14 14 0 0 1 -6 -26 a12 12 0 0 1 2 -8 Z";
    default:
      return "M30 32 h40 a8 8 0 0 1 8 8 v38 a8 8 0 0 1 -8 8 h-40 a8 8 0 0 1 -8 -8 v-38 a8 8 0 0 1 8 -8 Z";
  }
}

export function BridgeAvatar({ config, size = 48, className = "", label }: { config: AvatarConfig; size?: number; className?: string; label?: string }) {
  const uid = useId().replace(/:/g, "");
  const [body, accent] = PALETTES[config.palette % PALETTES.length] ?? PALETTES[0]!;
  const bg = BACKGROUNDS[config.background % BACKGROUNDS.length] ?? "#F8F9F6";
  const outline = config.style === 1;
  const ink = outline ? body : config.palette === 1 || config.palette === 2 ? "#173D32" : "#F8F9F6";
  const face = outline ? body : ink;
  const d = bodyPath(config.shape % 6);

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label ?? "Personlig avatar"} className={`shrink-0 ${className}`}>
      <defs>
        <clipPath id={`clip-${uid}`}>
          <path d={d} />
        </clipPath>
      </defs>
      <rect width={100} height={100} rx={22} fill={bg} />
      <path d={d} fill={outline ? bg : body} stroke={outline ? body : "none"} strokeWidth={outline ? 4 : 0} />
      {config.style === 2 && <rect x={50} y={0} width={50} height={100} fill={accent} opacity={0.55} clipPath={`url(#clip-${uid})`} />}
      <g clipPath={`url(#clip-${uid})`} opacity={0.35} fill={accent} stroke={accent}>
        {config.pattern === 1 && [36, 48, 60, 72, 84].map((y) => <rect key={y} x={0} y={y} width={100} height={4} stroke="none" />)}
        {config.pattern === 2 && [32, 44, 56, 68, 80].flatMap((y) => [30, 42, 54, 66, 78].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2} stroke="none" />))}
        {config.pattern === 3 && [30, 42, 54, 66, 78].map((v) => <g key={v}><line x1={v} y1={0} x2={v} y2={100} strokeWidth={1.5} /><line x1={0} y1={v + 6} x2={100} y2={v + 6} strokeWidth={1.5} /></g>)}
        {config.pattern === 4 && [62, 72, 82].map((y) => <path key={y} d={`M0 ${y} q8 -6 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0`} fill="none" strokeWidth={3} />)}
      </g>
      {/* Uttryck */}
      <g fill={face} stroke={face} strokeLinecap="round" strokeWidth={3}>
        {config.expression === 0 && (<><circle cx={42} cy={55} r={3} stroke="none" /><circle cx={58} cy={55} r={3} stroke="none" /><path d="M42 65 q8 7 16 0" fill="none" /></>)}
        {config.expression === 1 && (<><line x1={38} y1={56} x2={46} y2={56} /><line x1={54} y1={56} x2={62} y2={56} /><line x1={45} y1={66} x2={55} y2={66} /></>)}
        {config.expression === 2 && (<><circle cx={50} cy={55} r={7} fill="none" /><circle cx={50} cy={55} r={2.5} stroke="none" /><path d="M45 68 q5 3 10 0" fill="none" /></>)}
        {config.expression === 3 && (<><circle cx={42} cy={56} r={2.5} stroke="none" /><circle cx={58} cy={56} r={2.5} stroke="none" /><line x1={43} y1={66} x2={57} y2={66} /></>)}
        {config.expression === 4 && (<><path d="M38 57 q4 -5 8 0" fill="none" /><path d="M54 57 q4 -5 8 0" fill="none" /><path d="M42 64 q8 8 16 0" fill="none" /></>)}
        {config.expression === 5 && (<><rect x={39} y={52} width={6} height={6} stroke="none" /><rect x={55} y={52} width={6} height={6} stroke="none" /><path d="M43 66 h14" fill="none" /></>)}
      </g>
      {/* Detaljer */}
      <g stroke={body} fill={accent} strokeWidth={3} strokeLinecap="round">
        {config.detail === 1 && (<><line x1={50} y1={30} x2={50} y2={18} /><circle cx={50} cy={15} r={4} stroke="none" fill={body} /></>)}
        {config.detail === 2 && (<><line x1={50} y1={30} x2={50} y2={20} /><path d="M50 22 q-10 -2 -12 -10 q10 0 12 10 Z" stroke="none" fill={accent === "#173D32" ? "#2E6F68" : accent} /></>)}
        {config.detail === 3 && [40, 50, 60].map((x) => <circle key={x} cx={x} cy={22} r={3.5} stroke="none" fill={body} />)}
        {config.detail === 4 && (<><path d="M34 34 q-6 -10 2 -16" fill="none" /><path d="M66 34 q6 -10 -2 -16" fill="none" /></>)}
      </g>
      {/* Accessoarer */}
      <g stroke={face} fill="none" strokeWidth={2.5}>
        {config.accessory === 1 && (<><circle cx={42} cy={55} r={6} /><circle cx={58} cy={55} r={6} /><line x1={48} y1={55} x2={52} y2={55} /></>)}
        {config.accessory === 2 && <rect x={28} y={74} width={44} height={7} rx={3} fill={accent} stroke="none" />}
        {config.accessory === 3 && <path d="M30 40 q20 -14 40 0 l10 2" stroke={accent} strokeWidth={5} />}
        {config.accessory === 4 && (<><path d="M27 54 a23 23 0 0 1 46 0" stroke={accent} strokeWidth={3.5} /><rect x={22} y={52} width={7} height={12} rx={3} fill={accent} stroke="none" /><rect x={71} y={52} width={7} height={12} rx={3} fill={accent} stroke="none" /></>)}
      </g>
    </svg>
  );
}

/** Neutral symbol som visas under matchningen i stället för avataren. */
export function AnonymousMark({ size = 48, label = "Anonym profil" }: { size?: number; label?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label} className="shrink-0">
      <rect width={100} height={100} rx={22} fill="#EEF1EC" />
      <g stroke="#68756E" strokeWidth={3} fill="none">
        <circle cx={50} cy={50} r={20} strokeDasharray="4 5" />
        <circle cx={50} cy={50} r={4} fill="#68756E" stroke="none" />
      </g>
    </svg>
  );
}
