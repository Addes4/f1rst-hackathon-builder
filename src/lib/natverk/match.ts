// Matchning: deterministisk poäng med förklaring, så att samma profil alltid får samma 8 förslag.
import type { Field, MatchReason, NetworkEvent, Profile, Restriction, Suggestion } from "./types";

/** Anonym profilrad, t.ex. "Kille, 23, HHS, finans". Inga namn, inga bilder. */
export function headline(p: Pick<Profile, "gender" | "age" | "school" | "field">): string {
  const parts = [p.gender === "Vill inte ange" ? null : p.gender, String(p.age), p.school, p.field.toLowerCase()];
  return parts.filter(Boolean).join(", ");
}

const RELATED: Partial<Record<Field, Field[]>> = {
  Finans: ["Konsult", "Entreprenörskap", "Tech"],
  Konsult: ["Finans", "Tech", "Entreprenörskap"],
  Tech: ["Industri & energi", "Konsult", "Finans", "Media & kultur"],
  Juridik: ["Offentlig sektor", "Finans"],
  Marknadsföring: ["Media & kultur", "Handel", "Entreprenörskap"],
  Entreprenörskap: ["Handel", "Marknadsföring", "Finans"],
  "Bygg & fastighet": ["Industri & energi"],
  "Vård & life science": ["Offentlig sektor"],
  "Industri & energi": ["Tech", "Bygg & fastighet"],
  Handel: ["Entreprenörskap", "Marknadsföring"],
  "Media & kultur": ["Marknadsföring", "Tech"],
  "Offentlig sektor": ["Juridik", "Vård & life science"],
};

const STOP = new Set([
  "och", "att", "som", "med", "för", "inom", "till", "från", "den", "det", "ett", "jag", "vill", "har", "inte",
  "fler", "mitt", "min", "mina", "eller", "efter", "under", "över", "unga", "första", "andra", "hjälpa", "jobb",
]);

function keywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-zåäöé]+/)
      .filter((w) => w.length >= 4 && !STOP.has(w)),
  );
}

const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} och ${xs.at(-1) ?? ""}`);

export function scorePair(me: Profile, other: Profile): { score: number; reasons: MatchReason[] } {
  const reasons: MatchReason[] = [];
  const add = (points: number, label: string) => {
    if (points > 0) reasons.push({ label, points });
  };

  if (me.field === other.field) add(30, `Samma område: ${me.field.toLowerCase()}`);
  else if (RELATED[me.field]?.includes(other.field) || other.wantsToHelp?.includes(me.field)) {
    add(14, `Närliggande område: ${other.field.toLowerCase()}`);
  }

  const mine = keywords(`${me.goals} ${me.experience} ${me.program}`);
  const theirs = keywords(`${other.goals} ${other.experience} ${other.title} ${other.program}`);
  const sharedWords = [...mine].filter((w) => theirs.has(w)).slice(0, 3);
  add(Math.min(15, sharedWords.length * 5), `Liknande mål och erfarenhet: ${list(sharedWords)}`);

  if (me.school === other.school && me.school !== "Gymnasiet") add(10, `Båda från ${me.school}`);

  const sharedTags = me.tags.filter((t) => other.tags.includes(t));
  add(Math.min(16, sharedTags.length * 8), `Liknande bakgrund: ${list(sharedTags.map((t) => t.toLowerCase()))}`);

  const helpMatch = me.help.filter((h) => other.help.includes(h));
  add(Math.min(12, helpMatch.length * 4), `${me.role === "adept" ? "Kan hjälpa med" : "Vill ha hjälp med"}: ${list(helpMatch.map((h) => h.toLowerCase()))}`);

  if (me.tags.includes("Behöver tjäna pengar nu") && other.help.includes("Tips om extrajobb")) {
    add(8, "Kan tipsa om betalda extrajobb nu");
  }

  const sharedInterests = me.interests.filter((i) => other.interests.map((x) => x.toLowerCase()).includes(i.toLowerCase()));
  add(Math.min(12, sharedInterests.length * 4), `Gemensamma intressen: ${list(sharedInterests.map((i) => i.toLowerCase()))}`);

  const sharedLang = me.languages.filter((l) => l !== "Svenska" && l !== "Engelska" && other.languages.includes(l));
  add(Math.min(8, sharedLang.length * 8), `Talar båda ${list(sharedLang.map((l) => l.toLowerCase()))}`);

  const formatOk = me.format === "Båda" || other.format === "Båda" || me.format === other.format;
  if (formatOk && (me.city === other.city || me.format !== "På plats" || other.format !== "På plats")) {
    add(4, me.city === other.city ? `Båda i ${me.city}` : "Kan ses digitalt");
  }

  const score = Math.min(100, reasons.reduce((a, r) => a + r.points, 0));
  reasons.sort((a, b) => b.points - a.points);
  return { score, reasons };
}

/** Säkerhetsregel: unga under 18 matchas bara med F1RST-kontrollerade mentorer och träffas aldrig på tu man hand. */
export function allowedPair(me: Profile, other: Profile): boolean {
  const young = me.role === "adept" ? me : other;
  const mentor = me.role === "mentor" ? me : other;
  if (young.age < 18 && !mentor.verified) return false;
  return true;
}

export function safetyNoteFor(me: Profile, other: Profile): string | null {
  const young = me.role === "adept" ? me : other;
  if (young.age < 18) return "Under 18: ni träffas i grupp eller digitalt med en förälder eller ledare med. Mentorn är kontrollerad av F1RST.";
  return null;
}

/** Den andra sidans svar. Seed-profilerna "har redan swipat" enligt en tydlig regel. */
export function likesBack(other: Profile, me: Profile, score: number): boolean {
  if (other.role === "mentor" && (other.hoursPerMonth ?? 0) <= 0) return false;
  return score >= 45 || other.field === me.field || (other.wantsToHelp?.includes(me.field) ?? false);
}

export const SUGGESTION_COUNT = 8;

export function suggestionsFor(me: Profile, pool: Profile[]): Suggestion[] {
  const wanted = me.role === "adept" ? "mentor" : "adept";
  return pool
    .filter((p) => p.role === wanted && p.id !== me.id && allowedPair(me, p))
    .map((p) => {
      const { score, reasons } = scorePair(me, p);
      return { profile: p, score, reasons, likesYouBack: likesBack(p, me, score), safetyNote: safetyNoteFor(me, p) };
    })
    .sort((a, b) => b.score - a.score || a.profile.id.localeCompare(b.profile.id))
    .slice(0, SUGGESTION_COUNT);
}

// ---------------------------------------------------------------------------
// Event: vem får anmäla sig?
// ---------------------------------------------------------------------------

export function restrictionLabel(r: Restriction): string {
  switch (r.kind) {
    case "alla":
      return "Öppet för alla";
    case "skola":
      return `Endast ${r.school}-studenter`;
    case "alder":
      return r.max >= 99 ? `Från ${r.min} år` : `${r.min}–${r.max} år`;
    case "roll":
      return r.role === "mentor" ? "Endast mentorer" : "Endast adepter";
  }
}

export function canAttend(event: NetworkEvent, me: Profile | null): { ok: boolean; reason: string } {
  if (!me) return { ok: false, reason: "Skapa en profil för att kunna anmäla dig." };
  const r = event.restriction;
  if (r.kind === "skola" && me.school !== r.school) return { ok: false, reason: `Bara för ${r.school}-studenter. Din profil: ${me.school}.` };
  if (r.kind === "alder" && (me.age < r.min || me.age > r.max)) return { ok: false, reason: `Åldersgräns ${restrictionLabel(r)}. Du är ${me.age}.` };
  if (r.kind === "roll" && me.role !== r.role) return { ok: false, reason: restrictionLabel(r) + "." };
  return { ok: true, reason: restrictionLabel(r) };
}

export function seatsLeft(event: NetworkEvent, signedUp: boolean): number {
  return Math.max(0, event.capacity - event.takenSeats - (signedUp ? 1 : 0));
}
