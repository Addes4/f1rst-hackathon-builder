// Officiell testdata (Excel) + programansvarigs ändringar + återbud → aktuell fördelning.
import * as core from "@/engine/core";

export interface OfficialOverrides {
  employeeHours: Record<string, number>;
  initiativeWanted: Record<string, number>;
  initiativeFeb: Record<string, boolean>;
  cancellations: string[];
}

export const EMPTY_OVERRIDES: OfficialOverrides = { employeeHours: {}, initiativeWanted: {}, initiativeFeb: {}, cancellations: [] };

export interface OfficialState {
  data: core.Dataset;
  base: core.AllocationResult;
  result: core.AllocationResult;
  locked: core.Booking[];
  outcomes: core.CancellationOutcome[];
  modified: boolean;
}

export function isModified(o: OfficialOverrides): boolean {
  return Object.keys(o.employeeHours).length > 0 || Object.keys(o.initiativeWanted).length > 0 || Object.keys(o.initiativeFeb).length > 0;
}

export function buildOfficial(o: OfficialOverrides): OfficialState {
  const employees = core.SEED.employees.map((e) => {
    const h = o.employeeHours[e.id];
    if (h === undefined || h === e.hours) return e;
    const modes = [...new Set(e.sessions.flatMap((s) => s.modes))];
    return { ...e, hours: h, sessions: core.parseOfferSessions(e.id, e.whenText, h, modes) };
  });
  const initiatives = core.SEED.initiatives.map((i) => ({
    ...i,
    hoursWanted: o.initiativeWanted[i.id] ?? i.hoursWanted,
    gotTimeLastMonth: o.initiativeFeb[i.id] ?? i.gotTimeLastMonth,
  }));
  let data: core.Dataset = { ...core.SEED, employees, initiatives };
  const base = core.allocate(data);
  let result = base;
  let locked: core.Booking[] = [];
  const outcomes: core.CancellationOutcome[] = [];
  for (const id of o.cancellations) {
    if (!data.employees.some((e) => e.id === id && !e.cancelled)) continue;
    const out = core.cancelEmployee(data, result, id);
    outcomes.push(out);
    data = out.data;
    result = out.after;
    locked = out.locked;
  }
  return { data, base, result, locked, outcomes, modified: isModified(o) };
}
