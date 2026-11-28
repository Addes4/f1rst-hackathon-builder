// Kontaktbanken – koppling mellan UI:t och fördelningsmotorn i ./core.
// UI:t använder typerna i ./types. Här översätts de till motorns modell och tillbaka.
import * as core from "./core";
import {
  CATEGORY_TO_MEETING,
  INITIAL_EMPLOYEES,
  INITIAL_INITIATIVES,
  MEETING_TO_CATEGORY,
  formatToModes,
  modesToFormat,
} from "./data";
import type {
  AllocationInput,
  AllocationResult,
  CancellationDiff,
  EmployeeOffer,
  InitiativeRequest,
  UnallocatedItem,
} from "./types";

function toCoreEmployee(o: EmployeeOffer): core.Employee {
  const [company = o.companyAndRole, ...rest] = o.companyAndRole.split(",");
  const modes = formatToModes(o.format);
  return {
    id: o.id,
    company: company.trim(),
    role: rest.join(",").trim(),
    offerText: o.offersDescription || o.offers.join(", "),
    categories: o.offers.map((m) => MEETING_TO_CATEGORY[m]),
    hours: o.hours,
    whenText: o.availability,
    sessions: o.sessions ?? core.parseOfferSessions(o.id, o.availability, o.hours, modes),
    groupMax: o.maxGroupSize,
    accessibleVenue: o.hasVenue,
  };
}

function toCoreInitiative(r: InitiativeRequest): core.Initiative {
  const ages = r.ageRange.match(/\d+/g)?.map(Number) ?? [];
  return {
    id: r.id,
    kind: r.bookedBy === "Initiativ" ? "initiative" : "individual",
    name: r.name,
    ageMin: r.minAge,
    ageMax: r.maxAge ?? ages[1] ?? ages[0] ?? r.minAge,
    youthCount: r.youthCount,
    needs: r.needs.map((m) => MEETING_TO_CATEGORY[m]),
    needsText: r.needsDescription || r.needs.join(", "),
    availabilityText: r.availability,
    windows: r.windows ?? core.parseWindows(r.availability),
    hoursWanted: r.requestedHours,
    gotTimeLastMonth: r.receivedTimeLastMonth,
  };
}

interface CoreState {
  data: core.Dataset;
  result: core.AllocationResult;
  locked: core.Booking[];
}

/** Grundfördelning, sedan varje återbud i tur och ordning utan att flytta bekräftade bokningar. */
function computeCore(input: Partial<AllocationInput>): CoreState {
  const employees = input.employees ?? INITIAL_EMPLOYEES;
  const initiatives = input.initiatives ?? INITIAL_INITIATIVES;
  let data: core.Dataset = {
    month: "mars",
    employees: employees.map(toCoreEmployee),
    initiatives: initiatives.map(toCoreInitiative),
    rules: core.SEED.rules,
  };
  let result = core.allocate(data);
  let locked: core.Booking[] = [];
  for (const id of input.cancelledEmployeeIds ?? []) {
    if (!data.employees.some((e) => e.id === id && !e.cancelled)) continue;
    const outcome = core.cancelEmployee(data, result, id);
    data = outcome.data;
    result = outcome.after;
    locked = outcome.locked;
  }
  return { data, result, locked };
}

function toUiResult(state: CoreState, input: Partial<AllocationInput>): AllocationResult {
  const { data, result, locked } = state;
  const offers = new Map((input.employees ?? INITIAL_EMPLOYEES).map((e) => [e.id, e]));
  const requests = new Map((input.initiatives ?? INITIAL_INITIATIVES).map((i) => [i.id, i]));
  const empLabel = (id: string) => `${id} · ${offers.get(id)?.companyAndRole ?? ""}`;
  const iniName = (id: string) => requests.get(id)?.name ?? id;

  const unallocated: UnallocatedItem[] = [];
  for (const i of result.initiatives) {
    const missing = i.wanted - i.got;
    if (missing <= 0) continue;
    unallocated.push({
      id: `ini-${i.initiativeId}`,
      kind: "initiativ",
      status: "saknas",
      targetName: `${i.initiativeId} · ${iniName(i.initiativeId)}`,
      hours: missing,
      reason: i.explanation.join(" "),
      suggestion:
        result.suggestions
          .filter((s) => s.initiativeId === i.initiativeId)
          .map((s) => s.text)
          .join(" ") || "Fler medarbetare med passande tider behövs.",
    });
  }
  for (const e of result.employees) {
    if (e.free <= 0 || e.status === "cancelled") continue;
    const noMatch = e.explanation.some((x) => x.includes("utan match"));
    unallocated.push({
      id: `emp-${e.employeeId}`,
      kind: "medarbetare",
      status: noMatch ? "utan match" : "reserv",
      targetName: empLabel(e.employeeId),
      hours: e.free,
      reason: e.explanation.join(" "),
      suggestion:
        result.suggestions
          .filter((s) => s.employeeId === e.employeeId)
          .map((s) => s.text)
          .join(" ") || "Behåll som reserv. Timmarna används automatiskt om någon lämnar återbud.",
    });
  }

  return {
    summary: {
      offeredHours: result.totals.offered,
      requestedHours: result.totals.wanted,
      bookedHours: result.totals.booked,
      unmatchedHours: result.totals.unmet,
      noMatchHours: result.totals.noMatch,
      reserveHours: result.totals.reserve,
    },
    bookings: result.bookings.map((b) => ({
      id: b.id,
      employeeId: b.employeeId,
      employeeLabel: empLabel(b.employeeId),
      initiativeId: b.initiativeId,
      initiativeName: iniName(b.initiativeId),
      meetingType: CATEGORY_TO_MEETING[b.category],
      dayAndTime: b.timeLabel,
      format: modesToFormat(b.modes),
      hours: b.hours,
      safetyNotes: b.safetyNotes,
      warnings: b.warnings,
    })),
    unallocated,
    checks: core.runChecks(data, result, { locked }).map((c) => ({
      id: c.id,
      title: c.label,
      rule: c.rule,
      passed: c.passed,
      explanation: c.details.join(" "),
      details: c.details,
    })),
    initiativeNotes: Object.fromEntries(result.initiatives.map((i) => [i.initiativeId, i.explanation])),
  };
}

export function allocate(input: Partial<AllocationInput> = {}): AllocationResult {
  return toUiResult(computeCore(input), input);
}

/** Återbud: fördela om lediga timmar och beskriv ändringen för varje berörd part. */
export function cancellationDiff(input: Partial<AllocationInput>, employeeId: string): CancellationDiff {
  const state = computeCore(input);
  const before = toUiResult(state, input);
  if (!state.data.employees.some((e) => e.id === employeeId && !e.cancelled)) {
    return { before, after: before, changes: [], affected: [] };
  }
  const outcome = core.cancelEmployee(state.data, state.result, employeeId);
  const after = toUiResult({ data: outcome.data, result: outcome.after, locked: outcome.locked }, input);
  return { before, after, changes: outcome.changes, affected: outcome.affected };
}

export * from "./data";
export * from "./types";
export type { Change } from "./core/types";
