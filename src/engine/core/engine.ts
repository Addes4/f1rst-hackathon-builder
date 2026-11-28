// Kontaktbanken – fördelningsmotor.
//
// Idé: varje pass (tillfälle) är en källa med timmar, varje initiativ en mottagare med önskade timmar.
// Säkerhetsregler, tid, form och innehåll avgör vilka kopplingar som ens är tillåtna (hårda krav).
// Fördelningsreglerna blir kostnader i ett min-cost-flow-problem:
//   1. första timmen till varje initiativ väger tyngst (regel 2),
//   2. initiativ som inte fick tid förra månaden går före (regel 3),
//   3. bland lika prioriterade sprids timmarna jämnt,
//   4. hellre ett pass där hela gruppen får plats.
// Eftersom varje timme har negativ kostnad bokas alltid så många timmar som möjligt (inget slösas).

import type {
  AllocationResult,
  Booking,
  CancellationOutcome,
  Category,
  Change,
  Dataset,
  Employee,
  EmployeeSummary,
  Initiative,
  InitiativeSummary,
  Mode,
  Session,
  Suggestion,
} from "./types.ts";
import { CATEGORY_LABEL } from "./data.ts";

// ---------------------------------------------------------------------------
// Matchning: får det här passet bokas av det här initiativet?
// ---------------------------------------------------------------------------

export type FailReason = "kategori" | "tid" | "form" | "säkerhet";

export interface PairCheck {
  ok: boolean;
  categories: Category[];
  modes: Mode[];
  failed: FailReason[];
  reasons: string[];
}

function lower(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/** Vilka former (på plats/digitalt) som går ihop i tid för passet och initiativet. */
export function feasibleModes(s: Session, ini: Initiative): { timeOk: boolean; modes: Mode[] } {
  let timeOk = false;
  const modes = new Set<Mode>();
  const need = s.flexible ? s.hours : s.end - s.start;
  for (const w of ini.windows) {
    if (!s.days.some((d) => w.days.includes(d))) continue;
    const overlap = Math.min(s.end, w.end) - Math.max(s.start, w.start);
    if (overlap < need) continue;
    timeOk = true;
    for (const m of s.modes) if (w.modes.includes(m)) modes.add(m);
  }
  return { timeOk, modes: [...modes] };
}

export function checkPair(emp: Employee, s: Session, ini: Initiative): PairCheck {
  const failed: FailReason[] = [];
  const reasons: string[] = [];
  const categories = ini.needs.filter((c) => emp.categories.includes(c));
  if (categories.length === 0) {
    failed.push("kategori");
    reasons.push(`${emp.id} erbjuder ${lower(emp.offerText)}, ${ini.id} behöver ${lower(ini.needsText)}.`);
  }
  if (ini.kind === "individual" && ini.ageMin < 18) {
    failed.push("säkerhet");
    reasons.push("Under 18 måste ett initiativ boka (säkerhetsregel 2).");
  }
  const { timeOk, modes } = feasibleModes(s, ini);
  if (!timeOk) {
    failed.push("tid");
    reasons.push(`${emp.id} kan ${lower(emp.whenText)}, ${ini.id} kan ${lower(ini.availabilityText)}.`);
  } else if (modes.length === 0) {
    failed.push("form");
    reasons.push(`${emp.id} och ${ini.id} kan på samma tid men inte i samma form (på plats/digitalt).`);
  }
  return { ok: failed.length === 0, categories, modes, failed, reasons };
}

export function safetyNotes(ini: Initiative, category: Category, modes: Mode[]): string[] {
  const notes: string[] = [];
  if (ini.ageMin < 18) {
    notes.push("Under 18: i grupp eller med ledare från initiativet på plats (säkerhetsregel 1)");
    notes.push("Bokas av initiativet (säkerhetsregel 2)");
    if (modes.includes("onsite")) notes.push("På plats = på arbetsplatsen (säkerhetsregel 4)");
    if (modes.includes("digital")) notes.push("Digitalt bara med initiativet närvarande (säkerhetsregel 4)");
    if (category === "mentorskap") {
      notes.push(
        ini.ageMax >= 18
          ? `Mentorskap på tu man hand bara för dem som fyllt 18, yngre deltar i grupp med ledare (säkerhetsregel 5)`
          : "Mentorskap bara i grupp med ledare (säkerhetsregel 5)",
      );
    }
  } else if (category === "mentorskap") {
    notes.push("Alla har fyllt 18: mentorskap på tu man hand är tillåtet (säkerhetsregel 5)");
  }
  return notes;
}

export function groupWarning(emp: Employee, ini: Initiative): string | null {
  if (emp.groupMax !== null && emp.groupMax < ini.youthCount) {
    return `Max ${emp.groupMax} av ${ini.youthCount} unga får plats vid tillfället. Dela gruppen eller välj vilka som följer med.`;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Min-cost flow (successiva kortaste vägar, SPFA – klarar negativa kostnader)
// ---------------------------------------------------------------------------

interface FlowEdge {
  to: number;
  rev: number;
  cap: number;
  cost: number;
}

function addEdge(g: FlowEdge[][], u: number, v: number, cap: number, cost: number): number {
  const gu = g[u] as FlowEdge[];
  const gv = g[v] as FlowEdge[];
  gu.push({ to: v, rev: gv.length, cap, cost });
  gv.push({ to: u, rev: gu.length - 1, cap: 0, cost: -cost });
  return gu.length - 1;
}

function minCostFlow(g: FlowEdge[][], s: number, t: number): void {
  const n = g.length;
  const edgeAt = (u: number, i: number) => (g[u] as FlowEdge[])[i] as FlowEdge;
  for (;;) {
    const dist: number[] = new Array(n).fill(Infinity);
    const inQueue: boolean[] = new Array(n).fill(false);
    const prevNode: number[] = new Array(n).fill(-1);
    const prevEdge: number[] = new Array(n).fill(-1);
    dist[s] = 0;
    const queue: number[] = [s];
    inQueue[s] = true;
    while (queue.length > 0) {
      const u = queue.shift() as number;
      inQueue[u] = false;
      const edges = g[u] as FlowEdge[];
      const du = dist[u] as number;
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i] as FlowEdge;
        if (e.cap > 0 && du + e.cost < (dist[e.to] as number)) {
          dist[e.to] = du + e.cost;
          prevNode[e.to] = u;
          prevEdge[e.to] = i;
          if (!inQueue[e.to]) {
            inQueue[e.to] = true;
            queue.push(e.to);
          }
        }
      }
    }
    const dt = dist[t] as number;
    if (dt === Infinity || dt >= 0) return;
    let f = Infinity;
    for (let v = t; v !== s; v = prevNode[v] as number) {
      f = Math.min(f, edgeAt(prevNode[v] as number, prevEdge[v] as number).cap);
    }
    for (let v = t; v !== s; v = prevNode[v] as number) {
      const e = edgeAt(prevNode[v] as number, prevEdge[v] as number);
      e.cap -= f;
      edgeAt(v, e.rev).cap += f;
    }
  }
}

// Kostnader. Nivåerna ligger långt isär så att en regel aldrig köps av en lägre.
const COST_FIRST_HOUR = -100000;
const COST_PRIORITY = -10000;
const COST_NORMAL = -5000;
const COST_FAIRNESS_STEP = 10;

// ---------------------------------------------------------------------------
// Fördelning
// ---------------------------------------------------------------------------

export interface AllocateOptions {
  /** Bokningar som redan är bekräftade och inte får flyttas (används vid återbud). */
  locked?: Booking[];
}

export function isPriority(data: Dataset, ini: Initiative): boolean {
  return data.rules.prioritizeNoTimeLastMonth && !ini.gotTimeLastMonth;
}

export function allocate(data: Dataset, opts: AllocateOptions = {}): AllocationResult {
  const employees = data.employees;
  const initiatives = data.initiatives;
  const sessions: { emp: Employee; s: Session }[] = [];
  for (const emp of employees) for (const s of emp.sessions) sessions.push({ emp, s });

  // Timmar per pass och initiativ, med låsta bokningar som start.
  const assigned = new Map<string, Map<string, number>>();
  const add = (sessionId: string, iniId: string, h: number) => {
    let m = assigned.get(sessionId);
    if (!m) {
      m = new Map();
      assigned.set(sessionId, m);
    }
    m.set(iniId, (m.get(iniId) ?? 0) + h);
  };
  const lockedGot = new Map<string, number>();
  for (const b of opts.locked ?? []) {
    for (const part of b.sessions) add(part.sessionId, b.initiativeId, part.hours);
    lockedGot.set(b.initiativeId, (lockedGot.get(b.initiativeId) ?? 0) + b.hours);
  }
  const usedHours = (sessionId: string) => {
    let sum = 0;
    for (const h of assigned.get(sessionId)?.values() ?? []) sum += h;
    return sum;
  };

  // Graf: S=0, T=1, pass, initiativ.
  const S = 0;
  const T = 1;
  const sessionNode = (i: number) => 2 + i;
  const iniNode = (j: number) => 2 + sessions.length + j;
  const g: FlowEdge[][] = Array.from({ length: 2 + sessions.length + initiatives.length }, () => []);
  const pairEdges: { si: number; ij: number; edge: number; cap: number }[] = [];

  sessions.forEach(({ emp, s }, si) => {
    const remaining = s.hours - usedHours(s.id);
    if (remaining <= 0) return;
    addEdge(g, S, sessionNode(si), remaining, 0);
    initiatives.forEach((ini, ij) => {
      if (!checkPair(emp, s, ini).ok) return;
      const penalty =
        data.rules.preferWholeGroup && emp.groupMax !== null && emp.groupMax < ini.youthCount
          ? ini.youthCount - emp.groupMax
          : 0;
      const edge = addEdge(g, sessionNode(si), iniNode(ij), remaining, penalty);
      pairEdges.push({ si, ij, edge, cap: remaining });
    });
  });

  initiatives.forEach((ini, ij) => {
    const base = isPriority(data, ini) ? COST_PRIORITY : COST_NORMAL;
    for (let k = (lockedGot.get(ini.id) ?? 0) + 1; k <= ini.hoursWanted; k++) {
      const cost = k === 1 && data.rules.minOneHour ? COST_FIRST_HOUR : base + COST_FAIRNESS_STEP * k;
      addEdge(g, iniNode(ij), T, 1, cost);
    }
  });

  minCostFlow(g, S, T);

  for (const pe of pairEdges) {
    const edge = (g[sessionNode(pe.si)] as FlowEdge[])[pe.edge] as FlowEdge;
    const flow = pe.cap - edge.cap;
    const sess = sessions[pe.si];
    const target = initiatives[pe.ij];
    if (flow > 0 && sess && target) add(sess.s.id, target.id, flow);
  }

  return buildResult(data, sessions, assigned);
}

// ---------------------------------------------------------------------------
// Resultat, förklaringar och förslag
// ---------------------------------------------------------------------------

function bookingLabel(emp: Employee, parts: { s: Session; hours: number }[]): string {
  const hours = parts.reduce((a, p) => a + p.hours, 0);
  if (parts.every((p) => p.s.flexible)) return `${emp.whenText} · ${hours} h`;
  const first = emp.whenText.split(",")[0];
  const n = parts.length;
  const full = parts.every((p) => p.hours === p.s.hours);
  return `${first} · ${n} ${n === 1 ? "tillfälle" : "tillfällen"}${full ? "" : ` (${hours} h)`}`;
}

function buildResult(
  data: Dataset,
  sessions: { emp: Employee; s: Session }[],
  assigned: Map<string, Map<string, number>>,
): AllocationResult {
  const iniById = new Map(data.initiatives.map((i) => [i.id, i]));

  // Bokningar per (medarbetare, initiativ).
  const bookings: Booking[] = [];
  for (const emp of data.employees) {
    for (const ini of data.initiatives) {
      const parts: { s: Session; hours: number }[] = [];
      for (const s of emp.sessions) {
        const h = assigned.get(s.id)?.get(ini.id) ?? 0;
        if (h > 0) parts.push({ s, hours: h });
      }
      if (parts.length === 0) continue;
      const modes = new Set<Mode>();
      let category: Category = ini.needs.find((c) => emp.categories.includes(c)) ?? (emp.categories[0] as Category);
      for (const p of parts) {
        const pc = checkPair(emp, p.s, ini);
        pc.modes.forEach((m) => modes.add(m));
        if (pc.categories[0]) category = pc.categories[0];
      }
      const modeList = [...modes];
      const warning = groupWarning(emp, ini);
      bookings.push({
        id: `${emp.id}-${ini.id}`,
        employeeId: emp.id,
        initiativeId: ini.id,
        sessions: parts.map((p) => ({ sessionId: p.s.id, hours: p.hours })),
        hours: parts.reduce((a, p) => a + p.hours, 0),
        category,
        modes: modeList,
        timeLabel: bookingLabel(emp, parts),
        safetyNotes: safetyNotes(ini, category, modeList),
        warnings: warning ? [warning] : [],
      });
    }
  }

  const gotBy = new Map<string, number>();
  for (const b of bookings) gotBy.set(b.initiativeId, (gotBy.get(b.initiativeId) ?? 0) + b.hours);
  const bookedByEmp = new Map<string, number>();
  for (const b of bookings) bookedByEmp.set(b.employeeId, (bookedByEmp.get(b.employeeId) ?? 0) + b.hours);

  // Medarbetare: lediga timmar är antingen reserv (någon kan använda dem) eller utan match.
  let noMatch = 0;
  let reserve = 0;
  const employees: EmployeeSummary[] = data.employees.map((emp) => {
    const booked = bookedByEmp.get(emp.id) ?? 0;
    const free = emp.hours - booked;
    if (emp.cancelled) {
      return { employeeId: emp.id, offered: 0, booked: 0, free: 0, status: "cancelled", explanation: ["Har lämnat återbud för månaden."] };
    }
    let freeNoMatch = 0;
    let freeReserve = 0;
    const eligibleIds = new Set<string>();
    for (const s of emp.sessions) {
      let used = 0;
      for (const h of assigned.get(s.id)?.values() ?? []) used += h;
      const left = s.hours - used;
      if (left <= 0) continue;
      const elig = data.initiatives.filter((ini) => checkPair(emp, s, ini).ok);
      elig.forEach((i) => eligibleIds.add(i.id));
      if (elig.length === 0) freeNoMatch += left;
      else freeReserve += left;
    }
    noMatch += freeNoMatch;
    reserve += freeReserve;

    const explanation: string[] = [];
    if (freeNoMatch > 0) {
      const relevant = data.initiatives.filter((ini) => ini.needs.some((c) => emp.categories.includes(c)));
      if (relevant.length === 0) {
        explanation.push(`Inget initiativ behöver ${lower(emp.offerText)} den här månaden.`);
      } else {
        for (const ini of relevant) {
          const first = emp.sessions[0];
          if (!first) continue;
          const pc = checkPair(emp, first, ini);
          if (!pc.ok) explanation.push(`Passar inte ${ini.id}: ${pc.reasons.join(" ")}`);
        }
      }
      explanation.unshift(`${freeNoMatch} h utan match. Verktyget bokar inte in något som inte passar.`);
    }
    if (freeReserve > 0) {
      explanation.push(
        `${freeReserve} h i reserv: ${[...eligibleIds].join(", ")} kan använda tiden men har redan fått det de bad om. Används vid återbud.`,
      );
    }
    let status: EmployeeSummary["status"] = "full";
    if (free > 0) status = booked > 0 ? "partial" : freeNoMatch > 0 ? "nomatch" : "reserve";
    return { employeeId: emp.id, offered: emp.hours, booked, free, status, explanation };
  });

  // Initiativ: förklara varje timme som saknas.
  const initiatives: InitiativeSummary[] = data.initiatives.map((ini) => {
    const got = gotBy.get(ini.id) ?? 0;
    const explanation: string[] = [];
    if (got < ini.hoursWanted) {
      const mentioned = new Set<string>();
      for (const c of ini.needs) {
        const offering = data.employees.filter((e) => !e.cancelled && e.sessions.length > 0 && e.categories.includes(c));
        if (offering.length === 0) {
          explanation.push(`Ingen medarbetare erbjuder ${lower(CATEGORY_LABEL[c])}.`);
          continue;
        }
        const wrongTime: Employee[] = [];
        for (const emp of offering) {
          if (mentioned.has(emp.id)) continue;
          mentioned.add(emp.id);
          const anyTime = emp.sessions.some((s) => checkPair(emp, s, ini).ok);
          if (!anyTime) {
            wrongTime.push(emp);
            continue;
          }
          const own = bookings.filter((b) => b.employeeId === emp.id && b.initiativeId === ini.id).reduce((a, b) => a + b.hours, 0);
          const others = bookings.filter((b) => b.employeeId === emp.id && b.initiativeId !== ini.id);
          if (others.length === 0) {
            explanation.push(`${emp.id} (${lower(CATEGORY_LABEL[c])}): alla ${own} h är redan era.`);
          } else {
            const list = others.map((b) => `${b.initiativeId} (${b.hours} h)`).join(", ");
            const prioOthers = others.some((b) => {
              const o = iniById.get(b.initiativeId);
              return o !== undefined && isPriority(data, o) && !isPriority(data, ini);
            });
            explanation.push(
              `${emp.id} (${lower(CATEGORY_LABEL[c])}): ${own > 0 ? `ni fick ${own} h, resten gick till` : "timmarna gick till"} ${list}${
                prioOthers ? ", som inte fick tid förra månaden (fördelningsregel 3)" : ""
              }.`,
            );
          }
        }
        if (wrongTime.length > 0) {
          const ids = wrongTime.map((e) => e.id);
          const who = ids.length === 1 ? (ids[0] ?? "") : `${ids.slice(0, -1).join(", ")} och ${ids.at(-1) ?? ""}`;
          const when = wrongTime.map((e) => lower(e.whenText.split(",")[0] ?? e.whenText)).join(", ");
          explanation.push(
            `${CATEGORY_LABEL[c]} hos ${who} ligger på tider som inte passar (${when}). Ni kan ${lower(ini.availabilityText)}.`,
          );
        }
      }
    }
    return {
      initiativeId: ini.id,
      wanted: ini.hoursWanted,
      got,
      bookingIds: bookings.filter((b) => b.initiativeId === ini.id).map((b) => b.id),
      explanation,
    };
  });

  // Förslag: tider som skulle låsa upp timmar, och vad som saknas.
  const suggestions: Suggestion[] = [];
  for (const es of employees) {
    if (es.free <= 0 || es.status === "cancelled") continue;
    const emp = data.employees.find((e) => e.id === es.employeeId) as Employee;
    if (emp.sessions.length === 0) continue;
    for (const is of initiatives) {
      const unmet = is.wanted - is.got;
      if (unmet <= 0) continue;
      const ini = iniById.get(is.initiativeId) as Initiative;
      const first = emp.sessions[0];
      if (!first) continue;
      const pc = checkPair(emp, first, ini);
      const cat = pc.categories[0];
      if (cat !== undefined && pc.categories.length > 0 && (pc.failed.includes("tid") || pc.failed.includes("form")) && !pc.failed.includes("säkerhet")) {
        suggestions.push({
          employeeId: emp.id,
          initiativeId: ini.id,
          text: `Om ${emp.id} kunde erbjuda en tid som passar ${ini.id} (${lower(ini.availabilityText)}) skulle ${ini.id} kunna få upp till ${Math.min(es.free, unmet)} h ${lower(CATEGORY_LABEL[cat])}.`,
        });
      }
    }
  }
  for (const is of initiatives) {
    const unmet = is.wanted - is.got;
    if (unmet <= 0) continue;
    const ini = iniById.get(is.initiativeId) as Initiative;
    if (suggestions.some((s) => s.initiativeId === ini.id)) continue;
    suggestions.push({
      initiativeId: ini.id,
      text: `${ini.id} saknar ${unmet} h. Det som skulle hjälpa: fler medarbetare som erbjuder ${lower(ini.needsText)} ${lower(ini.availabilityText)}.`,
    });
  }

  const offered = data.employees.reduce((a, e) => a + (e.cancelled ? 0 : e.hours), 0);
  const wanted = data.initiatives.reduce((a, i) => a + i.hoursWanted, 0);
  const booked = bookings.reduce((a, b) => a + b.hours, 0);
  const unmet = initiatives.reduce((a, i) => a + Math.max(0, i.wanted - i.got), 0);

  return {
    bookings,
    initiatives,
    employees,
    suggestions,
    totals: { offered, wanted, booked, noMatch, reserve, unmet },
  };
}

// ---------------------------------------------------------------------------
// Återbud: fördela om utan att flytta bekräftade bokningar, och visa vad som ändrats.
// ---------------------------------------------------------------------------

export function withCancellation(data: Dataset, employeeId: string): Dataset {
  return {
    ...data,
    employees: data.employees.map((e) =>
      e.id === employeeId ? { ...e, hours: 0, sessions: [], cancelled: true } : e,
    ),
  };
}

export function cancelEmployee(data: Dataset, before: AllocationResult, employeeId: string): CancellationOutcome {
  const reduced = withCancellation(data, employeeId);
  const locked = before.bookings.filter((b) => b.employeeId !== employeeId);
  const after = allocate(reduced, { locked });

  const iniName = (id: string) => data.initiatives.find((i) => i.id === id)?.name ?? id;
  const changes: Change[] = [];
  const beforeById = new Map(before.bookings.map((b) => [b.id, b]));
  const afterById = new Map(after.bookings.map((b) => [b.id, b]));

  for (const b of before.bookings) {
    const a = afterById.get(b.id);
    const lost = b.hours - (a?.hours ?? 0);
    if (lost <= 0) continue;
    const what = `${CATEGORY_LABEL[b.category]}, ${b.timeLabel}`;
    changes.push({
      partyId: b.initiativeId,
      partyType: "initiative",
      kind: "removed",
      text: `Inställt: ${b.employeeId} – ${what} (−${lost} h).`,
    });
    changes.push({
      partyId: b.employeeId,
      partyType: "employee",
      kind: "removed",
      text:
        b.employeeId === employeeId
          ? `Återbud registrerat. ${b.initiativeId} (${iniName(b.initiativeId)}) har fått besked.`
          : `Avbokat: ${b.initiativeId} (${iniName(b.initiativeId)}), −${lost} h.`,
    });
  }
  for (const a of after.bookings) {
    const b = beforeById.get(a.id);
    const gained = a.hours - (b?.hours ?? 0);
    if (gained <= 0) continue;
    changes.push({
      partyId: a.initiativeId,
      partyType: "initiative",
      kind: "added",
      text: `Ny bokning: ${a.employeeId} – ${CATEGORY_LABEL[a.category]}, ${a.timeLabel} (+${gained} h).`,
    });
    changes.push({
      partyId: a.employeeId,
      partyType: "employee",
      kind: "added",
      text: `Ny bokning: ${a.initiativeId} (${iniName(a.initiativeId)}), ${a.timeLabel} (+${gained} h).`,
    });
  }
  const affectedInitiatives = new Set(changes.filter((c) => c.partyType === "initiative").map((c) => c.partyId));
  for (const id of affectedInitiatives) {
    const gotBefore = before.initiatives.find((i) => i.initiativeId === id)?.got ?? 0;
    const s = after.initiatives.find((i) => i.initiativeId === id);
    if (!s) continue;
    changes.push({
      partyId: id,
      partyType: "initiative",
      kind: "summary",
      text: `${id} har nu ${s.got} av ${s.wanted} h (förut ${gotBefore} h).`,
    });
  }

  const affected = [...new Set(changes.map((c) => c.partyId))];
  return { employeeId, data: reduced, locked, before, after, changes, affected };
}
