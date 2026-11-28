// Anonyma avatarer: ett mönster på en dämpad bakgrund. Inga ansikten, så de säger inget om kön, ålder eller ursprung.

export type Glyph = "berg" | "sol" | "vag" | "lov" | "stjarna" | "mane" | "prickar" | "bagar";

export const GLYPH_LABEL: Record<Glyph, string> = {
  berg: "Berg",
  sol: "Sol",
  vag: "Våg",
  lov: "Löv",
  stjarna: "Stjärna",
  mane: "Måne",
  prickar: "Prickar",
  bagar: "Bågar",
};

const BACKGROUNDS = [
  { id: "sand", color: "oklch(0.92 0.03 80)" },
  { id: "salvia", color: "oklch(0.9 0.03 150)" },
  { id: "dimma", color: "oklch(0.91 0.025 230)" },
  { id: "lera", color: "oklch(0.88 0.035 45)" },
] as const;

const GLYPHS = Object.keys(GLYPH_LABEL) as Glyph[];

export interface AvatarPreset {
  id: string;
  glyph: Glyph;
  background: string;
  label: string;
}

export const AVATARS: AvatarPreset[] = GLYPHS.flatMap((glyph, gi) =>
  [BACKGROUNDS[gi % 4], BACKGROUNDS[(gi + 2) % 4]].map((bg) => ({
    id: `${glyph}-${bg?.id}`,
    glyph,
    background: bg?.color ?? "oklch(0.92 0 0)",
    label: GLYPH_LABEL[glyph],
  })),
);

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Vald avatar, annars en fast avatar utifrån profilens id. */
export function avatarFor(p: { id: string; avatar?: string }): AvatarPreset {
  return AVATARS.find((a) => a.id === p.avatar) ?? (AVATARS[hash(p.id) % AVATARS.length] as AvatarPreset);
}
