// Anonym matchning. Regelbaserad semantisk modell (demoläge): fritext och val översätts till begrepp,
// så att t.ex. "bygga egna digitala produkter" och "tekniskt entreprenörskap" räknas som närliggande.
// Namn, avatar, ålder och kön används aldrig i poängen. Ålder hanteras separat av säkerhetsreglerna.
import type { Day } from "@/engine/core";
import { DAY_SHORT } from "@/engine/core";
import type { AvailabilitySlot, MatchExplanation, Person, Weights } from "./types";

interface Concept {
  id: string;
  label: string;
  words: string[];
}

export const CONCEPTS: Concept[] = [
  { id: "entreprenorskap", label: "entreprenörskap", words: ["entreprenör", "starta eget", "startup", "eget företag", "eget bolag", "grundare", "grundade", "egen verksamhet", "designstudio", "affär"] },
  { id: "produkt", label: "att bygga digitala produkter", words: ["digitala produkter", "bygga appar", "egna appar", "saas", "produktbyrå", "portfolio"] },
  { id: "tech", label: "teknik", words: ["tech", "teknik", "kod", "utvecklare", "programmering", "mjukvara", "webb", "datateknik", "it", "backend", "tekniska"] },
  { id: "ai", label: "AI", words: ["ai", "artificiell", "maskininlärning", "automatisering"] },
  { id: "konsult", label: "consulting", words: ["konsult", "consulting", "strategi", "case", "management"] },
  { id: "finans", label: "finans", words: ["finans", "bank", "investment", "aktier", "börs", "värdering", "revision", "ekonomi", "analytiker"] },
  { id: "juridik", label: "juridik", words: ["juridik", "jurist", "advokat", "juristprogrammet"] },
  { id: "vard", label: "vården", words: ["vård", "sjuksköterska", "undersköterska", "friskvård", "hälsa"] },
  { id: "handel", label: "handeln", words: ["handel", "butik", "kassör", "kassa", "café", "restaurang", "kundservice", "lager"] },
  { id: "extrajobb", label: "att hitta betalt jobb", words: ["extrajobb", "betalt", "första jobb", "trainee", "jobb snabbt", "rekrytering", "rekryterar"] },
  { id: "karriar", label: "karriärplanering", words: ["intervju", "cv", "praktik", "karriär", "juniorjobb", "sommarpraktik", "nätverk"] },
  { id: "studier", label: "studieval", words: ["studieval", "antagning", "plugga", "studieteknik", "komvux", "utbildning", "yrkeshögskola"] },
  { id: "ledarskap", label: "ledarskap", words: ["ledare", "ledarskap", "chef", "ordförande", "teamledare", "tech lead"] },
  { id: "traning", label: "träning", words: ["träning", "tränar", "gym", "löpning", "springer", "styrka"] },
  { id: "bollsport", label: "lagsport", words: ["fotboll", "basket", "padel", "korpen"] },
  { id: "debatt", label: "debatt och argumentation", words: ["debatt", "argument", "argumentation"] },
  { id: "lasning", label: "läsning", words: ["läsning", "läser mycket", "böcker"] },
  { id: "kreativt", label: "design och kreativitet", words: ["design", "formgiv", "grafisk", "musik", "kreativ"] },
  { id: "spel", label: "spel", words: ["gaming", "strategispel", "spel"] },
  { id: "mat", label: "matlagning", words: ["matlagning", "lagar mat"] },
  { id: "klattring", label: "klättring", words: ["klättr"] },
];

const LABEL = new Map(CONCEPTS.map((c) => [c.id, c.label]));

const RELATED: [string, string][] = [
  ["entreprenorskap", "produkt"], ["produkt", "tech"], ["tech", "ai"], ["konsult", "entreprenorskap"], ["konsult", "finans"],
  ["ai", "konsult"], ["finans", "extrajobb"], ["handel", "extrajobb"], ["karriar", "extrajobb"], ["studier", "karriar"],
  ["traning", "bollsport"], ["juridik", "debatt"], ["vard", "entreprenorskap"], ["kreativt", "produkt"], ["ledarskap", "konsult"],
];
const isRelated = (a: string, b: string) => RELATED.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Tar bort namn, e-post och telefonnummer ur fritext innan den används. */
export function sanitize(text: string, name: string): string {
  let t = text.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[e-post borttagen]").replace(/(\+46|0)[\d\s-]{7,}/g, "[nummer borttaget]");
  for (const part of name.split(/\s+/).filter((p) => p.length > 1)) t = t.replace(new RegExp(`\\b${part}\\b`, "gi"), "[namn]");
  return t;
}

export function conceptsOf(texts: (string | undefined)[], name: string): Set<string> {
  const text = sanitize(texts.filter(Boolean).join(" · "), name).toLowerCase();
  const out = new Set<string>();
  for (const c of CONCEPTS) if (c.words.some((w) => text.includes(w))) out.add(c.id);
  return out;
}

function overlap(a: Set<string>, b: Set<string>): { exact: string[]; related: string[] } {
  const exact = [...a].filter((x) => b.has(x));
  const related = [...a].filter((x) => !b.has(x) && [...b].some((y) => isRelated(x, y)));
  return { exact, related };
}

function ratio(a: Set<string>, b: Set<string>): number {
  if (a.size === 0) return 0;
  const { exact, related } = overlap(a, b);
  return Math.min(1, (exact.length + related.length * 0.5) / Math.min(a.size, 3));
}

// ---------------------------------------------------------------------------
// Tider
// ---------------------------------------------------------------------------

export function meetingMinutes(adept: Person): number {
  return adept.access.includes("Kortare möten (60 min)") ? 60 : 90;
}

export function commonTimes(a: Person, b: Person, minutes = 90): string[] {
  const need = minutes / 60;
  const out: string[] = [];
  const formatOk = (x: AvailabilitySlot, y: AvailabilitySlot) => {
    const digitalOnly = x.digitalOnly || y.digitalOnly || a.format === "digitalt" || b.format === "digitalt";
    const onsiteOnly = a.format === "på plats" || b.format === "på plats";
    return !(digitalOnly && onsiteOnly);
  };
  for (const x of a.availability) {
    for (const y of b.availability) {
      if (!formatOk(x, y)) continue;
      const start = Math.max(x.start, y.start);
      const end = Math.min(x.end, y.end);
      if (end - start < need) continue;
      const days = x.days.filter((d) => y.days.includes(d)) as Day[];
      if (days.length === 0) continue;
      const digital = x.digitalOnly || y.digitalOnly || a.format === "digitalt" || b.format === "digitalt";
      const dayText = days.length >= 5 ? (days.length === 7 ? "alla dagar" : "vardagar") : days.map((d) => DAY_SHORT[d]).join(", ");
      out.push(`${dayText} ${start}–${end}${digital ? " (digitalt)" : ""}`);
    }
  }
  return [...new Set(out)];
}

// ---------------------------------------------------------------------------
// Poäng och förklaring
// ---------------------------------------------------------------------------

export function explain(adept: Person, mentor: Person, w: Weights): MatchExplanation {
  const adeptAmb = conceptsOf([adept.ambitions, adept.careerGoals, ...adept.industries], adept.name);
  const mentorExp = conceptsOf([mentor.experience, mentor.currentRole, mentor.industry, mentor.journey, mentor.ambitions, mentor.careerGoals, ...mentor.industries], mentor.name);
  const adeptNeeds = conceptsOf([...adept.learn, ...adept.help, adept.devAreas], adept.name);
  const mentorComp = conceptsOf([...mentor.learn, ...mentor.help, mentor.experience], mentor.name);
  const adeptInt = conceptsOf(adept.interests, adept.name);
  const mentorInt = conceptsOf([...mentor.interests, mentor.description], mentor.name);

  const amb = ratio(adeptAmb, mentorExp);
  const helpTags = adept.help.filter((h) => mentor.help.includes(h));
  const exp = Math.min(1, ratio(adeptNeeds, mentorComp) * 0.75 + Math.min(1, helpTags.length / 2) * 0.25);
  const intOv = overlap(adeptInt, mentorInt);
  const exactInterests = adept.interests.filter((i) => mentor.interests.map((x) => x.toLowerCase()).includes(i.toLowerCase()));
  const ints = Math.min(1, (intOv.exact.length + intOv.related.length * 0.5 + exactInterests.length * 0.5) / 3);
  const sharedComm = adept.commStyle.filter((c) => mentor.commStyle.includes(c));
  const formatOk = adept.format === "båda" || mentor.format === "båda" || adept.format === mentor.format;
  const comm = Math.min(1, (sharedComm.length / Math.max(1, Math.min(2, adept.commStyle.length))) * 0.7 + (formatOk ? 0.3 : 0));

  const total = w.ambition + w.experience + w.interests + w.communication || 1;
  const score = Math.round((w.ambition * amb + w.experience * exp + w.interests * ints + w.communication * comm) * (100 / total));

  const keepCase = (i: string) => (i === i.toUpperCase() ? i : i.toLowerCase());
  const sharedInterests = [...new Set([...exactInterests.map(keepCase), ...intOv.exact.map((c) => LABEL.get(c) ?? c)])].slice(0, 5);
  const ambOv = overlap(adeptAmb, mentorExp);
  const sharedAmbitions = [...ambOv.exact, ...ambOv.related].map((c) => LABEL.get(c) ?? c).slice(0, 4);
  const compOv = overlap(adeptNeeds, mentorComp);
  const complements = [
    ...mentor.learn.filter((l) => adept.learn.some((x) => x.toLowerCase() === l.toLowerCase()) || [...compOv.exact].some((c) => conceptsOf([l], "").has(c))),
    ...helpTags,
  ].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);

  const minutes = meetingMinutes(adept);
  const times = commonTimes(adept, mentor, minutes);
  const blockers: string[] = [];
  if (times.length === 0) blockers.push(`Inga gemensamma tider för ett möte på ${minutes} minuter.`);
  if (adept.age < 18) blockers.push("Under 18: individuellt mentorskap är inte tillåtet. Bokas som gruppaktivitet via ett ansvarigt initiativ.");
  if (adept.age < 18 && !mentor.verified) blockers.push("Mentorn är inte verifierad för möten med minderåriga.");

  const goals: string[] = [];
  if (adept.needsPaidJob) goals.push("Söka minst fem extrajobb eller betalda praktikplatser inom fyra veckor");
  goals.push(adept.careerGoals.replace(/\.$/, ""));
  if (adept.devAreas) goals.push(`Utveckla: ${adept.devAreas.replace(/\.$/, "").toLowerCase()}`);
  if (complements[0]) goals.push(`Bli tryggare i ${complements[0].toLowerCase()}`);

  const parts = [
    { key: "ambition" as const, label: "Ambitioner och karriärmål", value: Math.round(amb * 100) },
    { key: "experience" as const, label: "Mentorns erfarenhet mot dina behov", value: Math.round(exp * 100) },
    { key: "interests" as const, label: "Gemensamma intressen", value: Math.round(ints * 100) },
    { key: "communication" as const, label: "Kommunikation och samarbete", value: Math.round(comm * 100) },
  ];

  const sentences: string[] = [];
  if (sharedInterests.length >= 2) sentences.push(`Ni delar ett intresse för ${sharedInterests[0]} och ${sharedInterests[1]}.`);
  else if (sharedInterests.length === 1) sentences.push(`Ni delar ett intresse för ${sharedInterests[0]}.`);
  if (mentor.currentRole) {
    sentences.push(
      `Mentorn arbetar som ${mentor.currentRole.toLowerCase()}${sharedAmbitions.length ? `, vilket ligger nära dina ambitioner inom ${sharedAmbitions.slice(0, 2).join(" och ")}` : ""}.`,
    );
  }
  if (complements.length) sentences.push(`Mentorn kan hjälpa dig med ${complements.slice(0, 3).map((c) => c.toLowerCase()).join(", ")}.`);
  if (adept.needsPaidJob && mentor.help.includes("Extrajobb")) sentences.push("Mentorn rekryterar själv och kan hjälpa dig att hitta ett betalt jobb snabbt.");
  if (sharedComm.length) sentences.push(`Ni föredrar båda samtal som är ${sharedComm[0]?.toLowerCase()}.`);

  return {
    adeptId: adept.id,
    mentorId: mentor.id,
    score: Math.max(0, Math.min(100, score)),
    parts,
    sharedInterests,
    sharedAmbitions,
    complements,
    devAreas: adept.devAreas ? [adept.devAreas] : [],
    times,
    goals: goals.slice(0, 4),
    text: sentences.join(" "),
    feasible: blockers.length === 0,
    blockers,
  };
}

// ---------------------------------------------------------------------------
// Gruppoptimering: ingen populär mentor får alla. Min-cost flow, maximera antal par och sedan poäng.
// ---------------------------------------------------------------------------

export function mentorSeats(m: Person): number {
  return Math.max(1, Math.floor((m.maxHours ?? 4.5) / 4.5));
}

export interface GroupResult {
  pairs: Map<string, string>;
  matrix: MatchExplanation[];
}

export function groupMatch(adepts: Person[], mentors: Person[], w: Weights, declined: Set<string>): GroupResult {
  const matrix: MatchExplanation[] = [];
  for (const a of adepts) for (const m of mentors) matrix.push(explain(a, m, w));
  const n = 2 + adepts.length + mentors.length;
  type E = { to: number; rev: number; cap: number; cost: number };
  const g: E[][] = Array.from({ length: n }, () => []);
  const add = (u: number, v: number, cap: number, cost: number) => {
    const gu = g[u] as E[];
    const gv = g[v] as E[];
    gu.push({ to: v, rev: gv.length, cap, cost });
    gv.push({ to: u, rev: gu.length - 1, cap: 0, cost: -cost });
  };
  adepts.forEach((a, i) => {
    add(0, 2 + i, 1, 0);
    mentors.forEach((m, j) => {
      const ex = matrix.find((x) => x.adeptId === a.id && x.mentorId === m.id);
      if (!ex || !ex.feasible || declined.has(`${a.id}:${m.id}`) || ex.score < 25) return;
      add(2 + i, 2 + adepts.length + j, 1, -1000 - ex.score);
    });
  });
  mentors.forEach((m, j) => add(2 + adepts.length + j, 1, mentorSeats(m), 0));
  for (;;) {
    const dist: number[] = new Array(n).fill(Infinity);
    const pn: number[] = new Array(n).fill(-1);
    const pe: number[] = new Array(n).fill(-1);
    const inQ: boolean[] = new Array(n).fill(false);
    dist[0] = 0;
    const q = [0];
    while (q.length) {
      const u = q.shift() as number;
      inQ[u] = false;
      (g[u] as E[]).forEach((e, k) => {
        const nd = (dist[u] as number) + e.cost;
        if (e.cap > 0 && nd < (dist[e.to] as number)) {
          dist[e.to] = nd;
          pn[e.to] = u;
          pe[e.to] = k;
          if (!inQ[e.to]) {
            inQ[e.to] = true;
            q.push(e.to);
          }
        }
      });
    }
    if ((dist[1] as number) === Infinity || (dist[1] as number) >= 0) break;
    for (let v = 1; v !== 0; v = pn[v] as number) {
      const e = (g[pn[v] as number] as E[])[pe[v] as number] as E;
      e.cap -= 1;
      ((g[v] as E[])[e.rev] as E).cap += 1;
    }
  }
  const pairs = new Map<string, string>();
  adepts.forEach((a, i) => {
    for (const e of g[2 + i] as E[]) {
      if (e.to >= 2 + adepts.length && e.cap === 0) {
        const m = mentors[e.to - 2 - adepts.length];
        if (m) pairs.set(a.id, m.id);
      }
    }
  });
  return { pairs, matrix };
}
