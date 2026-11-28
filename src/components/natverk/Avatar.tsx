import type { AvatarPreset, Glyph } from "@/lib/natverk/avatars";

const INK = "oklch(0.26 0 0)";

function GlyphShape({ glyph }: { glyph: Glyph }) {
  switch (glyph) {
    case "berg":
      return <path d="M12 45 L27 22 L35 33 L41 26 L53 45 Z" fill={INK} />;
    case "sol":
      return (
        <g stroke={INK} strokeWidth={3} strokeLinecap="round">
          <circle cx={32} cy={32} r={8} fill={INK} stroke="none" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
            const r = (a * Math.PI) / 180;
            return <line key={a} x1={32 + Math.cos(r) * 13} y1={32 + Math.sin(r) * 13} x2={32 + Math.cos(r) * 18} y2={32 + Math.sin(r) * 18} />;
          })}
        </g>
      );
    case "vag":
      return (
        <g stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round">
          {[24, 32, 40].map((y) => (
            <path key={y} d={`M14 ${y} q4.5 -5 9 0 t9 0 t9 0 t9 0`} />
          ))}
        </g>
      );
    case "lov":
      return (
        <path d="M17 46 C17 27 30 17 47 17 C47 35 37 46 17 46 Z" fill={INK} />
      );
    case "stjarna":
      return <polygon points="32,14 37,27 51,27 40,35 44,49 32,41 20,49 24,35 13,27 27,27" fill={INK} />;
    case "mane":
      return <path d="M37 15 A17 17 0 1 0 48 43 A13 13 0 1 1 37 15 Z" fill={INK} />;
    case "prickar":
      return (
        <g fill={INK}>
          {[20, 32, 44].flatMap((x) => [20, 32, 44].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r={3.2} />))}
        </g>
      );
    case "bagar":
      return (
        <g stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round">
          <path d="M14 44 A18 18 0 0 1 50 44" />
          <path d="M21 44 A11 11 0 0 1 43 44" />
          <path d="M28 44 A4 4 0 0 1 36 44" />
        </g>
      );
  }
}

export function Avatar({ preset, size = 48, className = "" }: { preset: AvatarPreset; size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={`Avatar: ${preset.label.toLowerCase()}`}
      className={`shrink-0 rounded-full ${className}`}
    >
      <circle cx={32} cy={32} r={32} fill={preset.background} />
      <GlyphShape glyph={preset.glyph} />
    </svg>
  );
}
