import { INITIAL_EMPLOYEES, INITIAL_INITIATIVES } from "./data";
import type { AllocationInput, AllocationResult } from "./types";

/**
 * Tom fördelningsmotor. Den riktiga motorn kopplas in senare via GitHub.
 * Returnerar alltid en tom fördelning så att hela UI:t läser direkt härifrån.
 */
export function allocate(input?: Partial<AllocationInput>): AllocationResult {
  const employees = input?.employees ?? INITIAL_EMPLOYEES;
  const initiatives = input?.initiatives ?? INITIAL_INITIATIVES;
  const cancelled = new Set(input?.cancelledEmployeeIds ?? []);

  const activeEmployees = employees.filter((e) => !cancelled.has(e.id));
  const offeredHours = activeEmployees.reduce((sum, e) => sum + e.hours, 0);
  const requestedHours = initiatives.reduce((sum, i) => sum + i.requestedHours, 0);

  return {
    summary: {
      offeredHours,
      requestedHours,
      bookedHours: 0,
      unmatchedHours: requestedHours,
    },
    bookings: [],
    unallocated: [],
    checks: [],
  };
}

export * from "./data";
export * from "./types";