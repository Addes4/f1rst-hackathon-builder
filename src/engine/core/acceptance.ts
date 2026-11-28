// De sju officiella acceptanstesterna och de negativa testerna. Allt beräknas från faktiska bokningar.
import type { AllocationResult, Dataset } from "./types.ts";
import { checkPair } from "./engine.ts";
import { runChecks } from "./checks.ts";
import { subgroups, validateBooking, type BookingProposal } from "./validate.ts";

export interface TestResult {
  id: string;
  title: string;
  passed: boolean;
  details: string[];
}

const eligibleInitiatives = (data: Dataset, empId: string): string[] => {
  const emp = data.employees.find((e) => e.id === empId);
  if (!emp) return [];
  return data.initiatives.filter((i) => emp.sessions.some((s) => checkPair(emp, s, i).ok)).map((i) => i.id);
};

export function officialTests(data: Dataset, result: AllocationResult): TestResult[] {
  const checks = runChecks(data, result);
  const byId = (id: string) => checks.find((c) => c.id === id);
  const bookingsOf = (emp: string) => result.bookings.filter((b) => b.employeeId === emp);
  const tests: TestResult[] = [];

  {
    const cap = byId("timmar");
    const time = byId("tid");
    tests.push({
      id: "T1",
      title: "Kapacitet och tillgänglighet",
      passed: !!cap?.passed && !!time?.passed,
      details: [...(cap?.details ?? []), ...(time?.details ?? [])],
    });
  }
  {
    const ids = ["M2", "M4", "M5", "M7"];
    const details: string[] = [];
    let passed = true;
    for (const id of ids) {
      const elig = eligibleInitiatives(data, id);
      const booked = [...new Set(bookingsOf(id).map((b) => b.initiativeId))];
      if (elig.join() !== "I5" || booked.some((b) => b !== "I5")) passed = false;
      details.push(`${id}: kan matchas med ${elig.join(", ") || "inget"} · bokad hos ${booked.join(", ") || "ingen (reserv)"}`);
    }
    tests.push({ id: "T2", title: "Kompatibla initiativ: M2, M4, M5 och M7 passar bara I5", passed, details });
  }
  {
    const m9 = result.employees.find((e) => e.employeeId === "M9");
    const passed = bookingsOf("M9").length === 0 && eligibleInitiatives(data, "M9").length === 0 && (m9?.explanation.length ?? 0) > 0;
    tests.push({ id: "T3", title: "Omöjlig matchning: M9 får ingen bokning", passed, details: m9?.explanation ?? [] });
  }
  {
    const i1 = data.initiatives.find((i) => i.id === "I1");
    const h = bookingsOf("M10").filter((b) => b.initiativeId === "I1").reduce((a, b) => a + b.hours, 0);
    const toI4 = bookingsOf("M10").filter((b) => b.initiativeId === "I4").reduce((a, b) => a + b.hours, 0);
    tests.push({
      id: "T4",
      title: "Prioritering: I1 får minst en timme med M10",
      passed: h >= 1 && i1?.gotTimeLastMonth === false,
      details: [`I1 fick ${h} h med M10 (fick ingen tid i februari). I4, som fick tid i februari, fick ${toI4} h med M10.`],
    });
  }
  {
    const details: string[] = [];
    let passed = true;
    for (const id of ["M2", "M5"]) {
      const emp = data.employees.find((e) => e.id === id);
      const i5 = data.initiatives.find((i) => i.id === "I5");
      if (!emp || !i5) continue;
      const g = subgroups(emp, i5);
      const v = validateBooking(data, { ...result, bookings: result.bookings.filter((b) => b.employeeId !== id) }, {
        employeeId: id, initiativeId: "I5", hours: 1, participants: i5.youthCount, format: "grupp",
      });
      if (v.ok || emp.groupMax === null) passed = false;
      const booked = bookingsOf(id).some((b) => b.initiativeId === "I5");
      details.push(
        `${id}: max ${emp.groupMax} per tillfälle. Bokning av alla ${i5.youthCount} blockeras. ${booked ? `Bokad delgrupp: ${g.participating} deltar, ${g.remaining} återstår.` : `Ej bokad (reserv). Delgrupp om ${g.participating} möjlig.`}`,
      );
      const b = bookingsOf(id).find((x) => x.initiativeId === "I5");
      if (b && b.warnings.length === 0) passed = false;
    }
    tests.push({ id: "T5", title: "Gruppstorlek: M2 max 6, M5 max 4", passed, details });
  }
  {
    const m6i3 = result.bookings.find((b) => b.employeeId === "M6" && b.initiativeId === "I3");
    const v = validateBooking(data, { ...result, bookings: result.bookings.filter((b) => b.employeeId !== "M6") }, {
      employeeId: "M6", initiativeId: "I3", hours: 1, participants: 1, format: "individuellt",
    });
    const groupForm = !!m6i3?.safetyNotes.some((n) => n.includes("säkerhetsregel 5"));
    tests.push({
      id: "T6",
      title: "Individuellt mentorskap med M6 bara från 18 år",
      passed: !v.ok && groupForm,
      details: [
        `Individuell bokning för I3 med okänd ålder: ${v.ok ? "tillåten (fel)" : "blockerad"}.`,
        m6i3 ? `Bokningen M6–I3 sker i grupp med ansvarig ledare.` : "M6–I3 är inte bokad.",
      ],
    });
  }
  {
    const details: string[] = [];
    let passed = true;
    for (const b of result.bookings.filter((x) => ["I1", "I2", "I3", "I4"].includes(x.initiativeId))) {
      const r1 = b.safetyNotes.some((n) => n.includes("säkerhetsregel 1"));
      const r2 = b.safetyNotes.some((n) => n.includes("säkerhetsregel 2"));
      const r4 = b.safetyNotes.some((n) => n.includes("säkerhetsregel 4"));
      const digitalOk = !b.modes.includes("digital") || b.safetyNotes.some((n) => n.includes("närvarande"));
      if (!(r1 && r2 && r4 && digitalOk)) passed = false;
      details.push(`${b.employeeId}–${b.initiativeId}: grupp/ledare ${r1 ? "✓" : "✕"}, initiativet bokar ${r2 ? "✓" : "✕"}, tillåten plats ${r4 && digitalOk ? "✓" : "✕"}`);
    }
    const contact = runChecks(data, result).find((c) => c.id === "kontakt");
    if (!contact?.passed) passed = false;
    details.push(contact?.details[0] ?? "");
    tests.push({ id: "T7", title: "Säkerhetsregler för I1, I2, I3 och I4", passed, details });
  }
  return tests;
}

export interface NegativeTest {
  id: string;
  title: string;
  proposal: BookingProposal;
  blocked: boolean;
  reasons: string[];
  alternative: string | null;
}

export function negativeTests(data: Dataset, result: AllocationResult): NegativeTest[] {
  const attempts: { id: string; title: string; proposal: BookingProposal }[] = [
    { id: "N1", title: "Boka en minderårig på ett individuellt möte", proposal: { employeeId: "M6", initiativeId: "I3", hours: 1, participants: 1, format: "individuellt", participantAge: 17 } },
    { id: "N2", title: "Boka åtta personer på M2:s studiebesök", proposal: { employeeId: "M2", initiativeId: "I5", hours: 1, participants: 8, format: "grupp" } },
    { id: "N3", title: "Överskrida en medarbetares kapacitet", proposal: { employeeId: "M1", initiativeId: "I2", hours: 1, participants: 4, format: "grupp" } },
    { id: "N4", title: "Boka ett initiativ på en otillgänglig tid", proposal: { employeeId: "M9", initiativeId: "I3", hours: 1, participants: 6, format: "grupp" } },
  ];
  return attempts.map((a) => {
    const v = validateBooking(data, result, a.proposal);
    return { ...a, blocked: !v.ok, reasons: v.reasons, alternative: v.alternative };
  });
}
