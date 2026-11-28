// Regelmotor för enskilda bokningar. Samma regler som fördelningen använder (checkPair), plus kapacitet,
// gruppstorlek, efterfrågan och säkerhet. Används av Nätverket, initiativen och Testcenter.
import type { AllocationResult, Dataset, Day, Employee, Initiative } from "./types.ts";
import { checkPair, feasibleModes } from "./engine.ts";
import { DAY_LABEL } from "./data.ts";

export interface BookingProposal {
  employeeId: string;
  initiativeId: string;
  hours: number;
  participants: number;
  format: "grupp" | "individuellt";
  /** Känd ålder för den enskilda deltagaren vid individuellt möte. Okänd = undefined. */
  participantAge?: number;
}

export interface Verdict {
  ok: boolean;
  reasons: string[];
  alternative: string | null;
}

export function freeHours(emp: Employee, result: AllocationResult): number {
  const used = result.bookings.filter((b) => b.employeeId === emp.id).reduce((a, b) => a + b.hours, 0);
  return Math.max(0, emp.hours - used);
}

export function validateBooking(data: Dataset, result: AllocationResult, p: BookingProposal): Verdict {
  const emp = data.employees.find((e) => e.id === p.employeeId);
  const ini = data.initiatives.find((i) => i.id === p.initiativeId);
  const reasons: string[] = [];
  if (!emp || emp.cancelled) return { ok: false, reasons: ["Medarbetaren finns inte eller har lämnat återbud."], alternative: null };
  if (!ini) return { ok: false, reasons: ["Initiativet finns inte."], alternative: null };

  const fits = emp.sessions.map((s) => checkPair(emp, s, ini));
  if (!fits.some((f) => f.categories.length > 0)) reasons.push(`${emp.id} erbjuder ${emp.offerText.toLowerCase()}, vilket inte motsvarar ${ini.id}:s behov (${ini.needsText.toLowerCase()}).`);
  if (!emp.sessions.some((s) => feasibleModes(s, ini).modes.length > 0)) {
    reasons.push(`Ingen gemensam tid: ${emp.id} kan ${emp.whenText.toLowerCase()}, ${ini.id} kan ${ini.availabilityText.toLowerCase()}.`);
  }

  const free = freeHours(emp, result);
  if (p.hours > free) reasons.push(`Kapacitet: ${emp.id} har ${free} h kvar av ${emp.hours} h. ${p.hours} h går inte att boka.`);

  const got = result.bookings.filter((b) => b.initiativeId === ini.id).reduce((a, b) => a + b.hours, 0);
  if (got + p.hours > ini.hoursWanted) reasons.push(`${ini.id} har redan ${got} av ${ini.hoursWanted} önskade timmar.`);

  if (emp.groupMax !== null && p.participants > emp.groupMax) {
    reasons.push(`Gruppstorlek: ${emp.id} tar emot högst ${emp.groupMax} unga per tillfälle. ${p.participants} går inte.`);
  }
  if (p.participants > ini.youthCount) reasons.push(`${ini.id} har bara ${ini.youthCount} unga.`);

  // Säkerhet
  if (ini.kind === "individual" && ini.ageMin < 18) reasons.push("Säkerhetsregel 2: den som är under 18 får inte boka själv. Ett initiativ måste boka.");
  if (p.format === "individuellt") {
    if (p.participantAge === undefined && ini.ageMin < 18) {
      reasons.push(`Säkerhetsregel 1 och 5: ${ini.id} har unga från ${ini.ageMin} år och deltagarens ålder är inte verifierad. Individuella möten kräver verifierad ålder 18+.`);
    } else if (p.participantAge !== undefined && p.participantAge < 18) {
      reasons.push("Säkerhetsregel 1 och 5: individuella möten och mentorskap på tu man hand är bara tillåtet från 18 år.");
    }
  }

  const ok = reasons.length === 0;
  let alternative: string | null = null;
  if (!ok) {
    if (p.format === "individuellt" && reasons.some((r) => r.includes("Säkerhetsregel 1"))) {
      alternative = `Boka i stället ett gruppmöte med en ansvarig ledare från ${ini.id} närvarande.`;
    } else if (emp.groupMax !== null && p.participants > emp.groupMax) {
      alternative = `Dela gruppen: högst ${emp.groupMax} deltagare vid det här tillfället, resten erbjuds ett annat pass.`;
    } else if (p.hours > free && free > 0) {
      alternative = `Boka ${free} h i stället.`;
    }
  }
  return { ok, reasons, alternative };
}

/** Delgrupper när en grupp är större än vad ett pass tillåter. */
export function subgroups(emp: Employee, ini: Initiative): { perSession: number; participating: number; remaining: number } {
  const per = emp.groupMax ?? ini.youthCount;
  const participating = Math.min(per, ini.youthCount);
  return { perSession: per, participating, remaining: ini.youthCount - participating };
}

// ---------------------------------------------------------------------------
// Veckoschema: relativa veckor 1–4 i mars (Excel anger inget år).
// ---------------------------------------------------------------------------

export interface ScheduleEntry {
  week: number;
  day: Day;
  start: number;
  end: number;
  employeeId: string;
  initiativeId: string;
  bookingId: string;
  /** true = föreslagen tid inom ett flexibelt erbjudande. */
  proposed: boolean;
}

const ORDER: Day[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export function schedule(data: Dataset, result: AllocationResult): ScheduleEntry[] {
  const entries: ScheduleEntry[] = [];
  for (const b of result.bookings) {
    const emp = data.employees.find((e) => e.id === b.employeeId);
    const ini = data.initiatives.find((i) => i.id === b.initiativeId);
    if (!emp || !ini) continue;
    b.sessions.forEach((part, idx) => {
      const s = emp.sessions.find((x) => x.id === part.sessionId);
      if (!s) return;
      if (!s.flexible) {
        const day = s.days[0] ?? "mon";
        const sameDay = emp.sessions.filter((x) => !x.flexible).findIndex((x) => x.id === s.id);
        entries.push({ week: (sameDay % 4) + 1, day, start: s.start, end: s.start + part.hours, employeeId: emp.id, initiativeId: ini.id, bookingId: b.id, proposed: false });
        return;
      }
      // Flexibelt: föreslå första gemensamma dag och tid, en per vecka.
      let placed = false;
      for (const w of ini.windows) {
        const day = ORDER.find((d) => s.days.includes(d) && w.days.includes(d));
        const start = Math.max(s.start, w.start);
        if (day && start + 1 <= Math.min(s.end, w.end) && s.modes.some((m) => w.modes.includes(m))) {
          entries.push({ week: (idx % 4) + 1, day, start, end: start + part.hours, employeeId: emp.id, initiativeId: ini.id, bookingId: b.id, proposed: true });
          placed = true;
          break;
        }
      }
      if (!placed) entries.push({ week: (idx % 4) + 1, day: "mon", start: s.start, end: s.start + 1, employeeId: emp.id, initiativeId: ini.id, bookingId: b.id, proposed: true });
    });
  }
  return entries.sort((a, b) => a.week - b.week || ORDER.indexOf(a.day) - ORDER.indexOf(b.day) || a.start - b.start);
}

export const DAY_SHORT: Record<Day, string> = Object.fromEntries(
  ORDER.map((d) => [d, DAY_LABEL[d].slice(0, 3)]),
) as Record<Day, string>;
