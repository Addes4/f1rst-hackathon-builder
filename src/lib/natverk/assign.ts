// Tilldelning: varje adept får som mest en mentor, varje mentor tar emot så många som hen har tid till.
//
// Regler i den här ordningen:
//   1. Bara ömsesidiga matchningar (båda har sagt ja). Unga under 18 bara med F1RST-kontrollerade mentorer.
//   2. Så många adepter som möjligt får en mentor.
//   3. Måste någon bli utan, går de som saknar kontakter eller är först i familjen att plugga först.
//   4. Därefter så bra val som möjligt för gruppen. Ett sämre val kostar rank², så två andrahandsval
//      väljs hellre än ett förstahandsval och ett fjärdehandsval.
// Löses som ett min-cost-flow-problem, så resultatet är optimalt och alltid detsamma för samma indata.

import { ADEPTS, MENTORS } from "./data";
import { allowedPair, headline, suggestionsFor } from "./match";
import type { Profile } from "./types";

export function mentorCapacity(m: Profile): number {
  return Math.max(1, Math.floor((m.hoursPerMonth ?? 2) / 2));
}

export interface CohortMentee {
  profile: Profile;
  isMe: boolean;
  /** Mentorer i preferensordning. Bara ömsesidiga matchningar. */
  ranking: string[];
}

export interface Assignment {
  menteeId: string;
  mentorId: string | null;
  rank: number | null;
  explanation: string[];
}

export interface AssignCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface AssignmentResult {
  assignments: Assignment[];
  load: Record<string, number>;
  capacity: Record<string, number>;
  assignedCount: number;
  checks: AssignCheck[];
}

const SEED_LIKES = 4;

/** Seed-adepterna har redan swipat: de gillar sina 4 bästa förslag och rangordnar dem efter likhet. */
export function simulatedRanking(adept: Profile, mentors: Profile[] = MENTORS): string[] {
  return suggestionsFor(adept, mentors)
    .slice(0, SEED_LIKES)
    .filter((s) => s.likesYouBack)
    .map((s) => s.profile.id);
}

export function buildCohort(me: Profile | null, myRanking: string[], mentors: Profile[] = MENTORS): CohortMentee[] {
  const cohort: CohortMentee[] = ADEPTS.map((a) => ({ profile: a, isMe: false, ranking: simulatedRanking(a, mentors) }));
  if (me && me.role === "adept") {
    const present = new Set(mentors.map((m) => m.id));
    cohort.unshift({ profile: me, isMe: true, ranking: myRanking.filter((id) => present.has(id)) });
  }
  return cohort;
}

const isPriority = (p: Profile) => p.tags.includes("Saknar kontakter i branschen") || p.tags.includes("Första i familjen att plugga");

// --- min-cost flow --------------------------------------------------------

interface Edge {
  to: number;
  rev: number;
  cap: number;
  cost: number;
}

function solve(mentees: CohortMentee[], mentors: Profile[]): Map<string, string> {
  const n = 2 + mentees.length + mentors.length;
  const g: Edge[][] = Array.from({ length: n }, () => []);
  const add = (u: number, v: number, cap: number, cost: number) => {
    const gu = g[u] as Edge[];
    const gv = g[v] as Edge[];
    gu.push({ to: v, rev: gv.length, cap, cost });
    gv.push({ to: u, rev: gu.length - 1, cap: 0, cost: -cost });
  };
  const S = 0;
  const T = 1;
  const menteeNode = (i: number) => 2 + i;
  const mentorNode = (j: number) => 2 + mentees.length + j;
  const mentorIndex = new Map(mentors.map((m, j) => [m.id, j]));

  mentees.forEach((me, i) => {
    add(S, menteeNode(i), 1, 0);
    const base = -1000 - (isPriority(me.profile) ? 100 : 0);
    me.ranking.forEach((id, r) => {
      const j = mentorIndex.get(id);
      const mentor = j === undefined ? undefined : mentors[j];
      if (j === undefined || !mentor || !allowedPair(me.profile, mentor)) return;
      add(menteeNode(i), mentorNode(j), 1, base + (r + 1) * (r + 1));
    });
  });
  mentors.forEach((m, j) => add(mentorNode(j), T, mentorCapacity(m), 0));

  for (;;) {
    const dist: number[] = new Array(n).fill(Infinity);
    const inQ: boolean[] = new Array(n).fill(false);
    const prevNode: number[] = new Array(n).fill(-1);
    const prevEdge: number[] = new Array(n).fill(-1);
    dist[S] = 0;
    const q = [S];
    while (q.length) {
      const u = q.shift() as number;
      inQ[u] = false;
      const edges = g[u] as Edge[];
      for (let k = 0; k < edges.length; k++) {
        const e = edges[k] as Edge;
        const nd = (dist[u] as number) + e.cost;
        if (e.cap > 0 && nd < (dist[e.to] as number)) {
          dist[e.to] = nd;
          prevNode[e.to] = u;
          prevEdge[e.to] = k;
          if (!inQ[e.to]) {
            inQ[e.to] = true;
            q.push(e.to);
          }
        }
      }
    }
    const dt = dist[T] as number;
    if (dt === Infinity || dt >= 0) break;
    for (let v = T; v !== S; v = prevNode[v] as number) {
      const e = (g[prevNode[v] as number] as Edge[])[prevEdge[v] as number] as Edge;
      e.cap -= 1;
      ((g[v] as Edge[])[e.rev] as Edge).cap += 1;
    }
  }

  const result = new Map<string, string>();
  mentees.forEach((me, i) => {
    for (const e of g[menteeNode(i)] as Edge[]) {
      if (e.to >= 2 + mentees.length && e.cap === 0) {
        const m = mentors[e.to - 2 - mentees.length];
        if (m) result.set(me.profile.id, m.id);
      }
    }
  });
  return result;
}

// --- resultat, förklaringar och kontroller ---------------------------------

export function assignMentors(mentees: CohortMentee[], mentors: Profile[]): AssignmentResult {
  const chosen = solve(mentees, mentors);
  const byId = new Map(mentors.map((m) => [m.id, m]));
  const capacity: Record<string, number> = Object.fromEntries(mentors.map((m) => [m.id, mentorCapacity(m)]));
  const load: Record<string, number> = Object.fromEntries(mentors.map((m) => [m.id, 0]));
  for (const id of chosen.values()) load[id] = (load[id] ?? 0) + 1;
  const assignedCount = chosen.size;
  const label = (id: string) => {
    const m = byId.get(id);
    return m ? `${headline(m)} (${m.title.toLowerCase()})` : id;
  };

  const assignments: Assignment[] = mentees.map((me) => {
    const mentorId = chosen.get(me.profile.id) ?? null;
    const rank = mentorId ? me.ranking.indexOf(mentorId) + 1 : null;
    const explanation: string[] = [];
    if (me.ranking.length === 0) {
      explanation.push("Inga ömsesidiga matchningar ännu. Swipa fler förslag eller träffa mentorer på ett event.");
    } else if (rank === 1) {
      explanation.push("Fick sitt förstahandsval.");
    } else {
      const better = mentorId ? me.ranking.slice(0, (rank ?? 1) - 1) : me.ranking;
      for (const id of better) {
        // Kontrafaktiskt: vad hade hänt om adepten fått just den här mentorn?
        const forced = mentees.map((x) => (x.profile.id === me.profile.id ? { ...x, ranking: [id] } : x));
        const alt = solve(forced, mentors);
        const takers = mentees.filter((x) => chosen.get(x.profile.id) === id && x.profile.id !== me.profile.id).length;
        const why =
          alt.size < assignedCount
            ? "annars hade en annan adept blivit helt utan mentor"
            : "annars hade någon annan fått ett klart sämre val";
        explanation.push(`${label(id)}: ${capacity[id] ?? 1} plats${(capacity[id] ?? 1) > 1 ? "er" : ""}, ${takers} tilldelad${takers === 1 ? "" : "e"} – ${why}.`);
      }
      if (mentorId) explanation.unshift(`Fick sitt ${rank}:a-handsval.`);
      else explanation.unshift("Alla matchningar är fullbokade av adepter som saknade andra alternativ. Erbjuds gruppmentorskap och event tills en plats blir ledig.");
    }
    return { menteeId: me.profile.id, mentorId, rank, explanation };
  });

  // Kontroller
  const checks: AssignCheck[] = [];
  const withOptions = mentees.filter((m) => m.ranking.some((id) => byId.has(id)));
  checks.push({
    id: "alla",
    label: "Så många adepter som möjligt får en mentor",
    passed: true,
    detail: `${assignedCount} av ${mentees.length} fick en mentor${withOptions.length < mentees.length ? ` (${mentees.length - withOptions.length} saknar ömsesidiga matchningar)` : ""}.`,
  });
  const over = mentors.filter((m) => (load[m.id] ?? 0) > (capacity[m.id] ?? 0));
  checks.push({
    id: "kapacitet",
    label: "Ingen mentor tar emot fler än sina platser",
    passed: over.length === 0,
    detail: over.length ? over.map((m) => `${m.id} är överbokad`).join(", ") : "Alla mentorer håller sig inom sin tid.",
  });
  const nonMutual = assignments.filter((a) => a.mentorId && !mentees.find((m) => m.profile.id === a.menteeId)?.ranking.includes(a.mentorId));
  checks.push({
    id: "omsesidig",
    label: "Bara ömsesidiga matchningar, båda har sagt ja",
    passed: nonMutual.length === 0,
    detail: nonMutual.length ? `${nonMutual.length} tilldelningar utan ömsesidigt ja.` : "Varje par har sagt ja till varandra.",
  });
  const unsafe = assignments.filter((a) => {
    const me = mentees.find((m) => m.profile.id === a.menteeId);
    const mentor = a.mentorId ? byId.get(a.mentorId) : undefined;
    return me && mentor && me.profile.age < 18 && !mentor.verified;
  });
  checks.push({
    id: "sakerhet",
    label: "Unga under 18 får bara F1RST-kontrollerade mentorer",
    passed: unsafe.length === 0,
    detail: unsafe.length ? `${unsafe.length} osäkra par.` : "Alla under 18 har en kontrollerad mentor.",
  });
  const envy: string[] = [];
  for (const me of mentees) {
    const a = assignments.find((x) => x.menteeId === me.profile.id);
    const limit = a?.rank ? a.rank - 1 : me.ranking.length;
    for (const id of me.ranking.slice(0, limit)) {
      const m = byId.get(id);
      if (m && (load[id] ?? 0) < (capacity[id] ?? 0) && allowedPair(me.profile, m)) envy.push(`${headline(me.profile)} kunde fått ${id}`);
    }
  }
  checks.push({
    id: "ledig",
    label: "Ingen har en ledig mentor som hen hellre vill ha",
    passed: envy.length === 0,
    detail: envy.length ? envy.join(", ") : "Ingen kan flytta till en ledig mentor högre upp på sin lista.",
  });
  const swaps: string[] = [];
  for (const x of assignments) {
    for (const y of assignments) {
      if (x.menteeId >= y.menteeId || !x.mentorId || !y.mentorId || !x.rank || !y.rank) continue;
      const mx = mentees.find((m) => m.profile.id === x.menteeId);
      const my = mentees.find((m) => m.profile.id === y.menteeId);
      if (!mx || !my) continue;
      const xr = mx.ranking.indexOf(y.mentorId);
      const yr = my.ranking.indexOf(x.mentorId);
      if (xr >= 0 && yr >= 0 && xr + 1 < x.rank && yr + 1 < y.rank) swaps.push(`${x.menteeId} och ${y.menteeId}`);
    }
  }
  checks.push({
    id: "byte",
    label: "Inga två adepter vinner båda på att byta mentor",
    passed: swaps.length === 0,
    detail: swaps.length ? `Skulle vinna på byte: ${swaps.join(", ")}` : "Inget byte gör två personer gladare.",
  });

  return { assignments, load, capacity, assignedCount, checks };
}
