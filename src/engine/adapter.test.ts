import { describe, expect, it } from "vitest";
import { INITIAL_EMPLOYEES, INITIAL_INITIATIVES, allocate, cancellationDiff } from "@/engine";

describe("Kontaktbanken-motorn via UI-gränssnittet", () => {
  const input = { employees: INITIAL_EMPLOYEES, initiatives: INITIAL_INITIATIVES };

  it("fördelar 25 av 33 timmar och klarar alla kontroller", () => {
    const r = allocate(input);
    expect(r.summary).toMatchObject({ offeredHours: 29, requestedHours: 33, bookedHours: 25, unmatchedHours: 8 });
    expect(r.checks.length).toBeGreaterThan(5);
    expect(r.checks.filter((c) => !c.passed)).toEqual([]);
    expect(r.unallocated.some((u) => u.targetName.startsWith("M9") && u.status === "utan match")).toBe(true);
  });

  it("återbud från M4 ger ny tid till I5 och meddelar berörda", () => {
    const d = cancellationDiff(input, "M4");
    expect(d.affected).toEqual(expect.arrayContaining(["I5", "M4"]));
    expect(d.after.bookings.some((b) => b.employeeId === "M4")).toBe(false);
    expect(d.after.checks.filter((c) => !c.passed)).toEqual([]);
    const viaState = allocate({ ...input, cancelledEmployeeIds: ["M4"] });
    expect(viaState.bookings.map((b) => b.id)).toEqual(d.after.bookings.map((b) => b.id));
  });
});
