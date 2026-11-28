// Kontroller som en bra fördelning klarar. Generella: de fungerar även när juryn ändrar i datan.
import type { AllocationResult, Booking, Check, Dataset, Employee, Initiative } from "./types.ts";
import { checkPair, isPriority } from "./engine.ts";

export interface CheckOptions {
  /** Bokningar som var bekräftade före ett återbud. De flyttas inte (lagets regel) och undantas från prioritetskontrollen. */
  locked?: Booking[];
}

export function runChecks(data: Dataset, result: AllocationResult, opts: CheckOptions = {}): Check[] {
  const lockedHours = new Map((opts.locked ?? []).map((b) => [b.id, b.hours]));
  const exempted = new Set<string>();
  const emp = new Map<string, Employee>(data.employees.map((e) => [e.id, e]));
  const ini = new Map<string, Initiative>(data.initiatives.map((i) => [i.id, i]));
  const got = new Map(result.initiatives.map((i) => [i.initiativeId, i.got]));
  const sessionOf = (e: Employee, id: string) => e.sessions.find((s) => s.id === id);
  const checks: Check[] = [];

  // 1. Timmar
  {
    const details: string[] = [];
    for (const e of data.employees) {
      const booked = result.bookings.filter((b) => b.employeeId === e.id).reduce((a, b) => a + b.hours, 0);
      if (booked > e.hours) details.push(`${e.id} har ${booked} h bokade men erbjöd ${e.hours} h.`);
      for (const s of e.sessions) {
        const used = result.bookings
          .flatMap((b) => b.sessions)
          .filter((p) => p.sessionId === s.id)
          .reduce((a, p) => a + p.hours, 0);
        if (used > s.hours) details.push(`Passet ${s.id} är överbokat (${used} av ${s.hours} h).`);
      }
    }
    checks.push({
      id: "timmar",
      label: "Ingen medarbetare får fler timmar bokade än hen har erbjudit",
      rule: "Fördelningsregel 1",
      passed: details.length === 0,
      details: details.length ? details : ["Alla medarbetare ligger inom sina erbjudna timmar."],
    });
  }

  // 2. Tider
  {
    const details: string[] = [];
    for (const b of result.bookings) {
      const e = emp.get(b.employeeId);
      const i = ini.get(b.initiativeId);
      if (!e || !i) continue;
      for (const part of b.sessions) {
        const s = sessionOf(e, part.sessionId);
        if (!s) {
          details.push(`${b.id} pekar på ett pass som inte finns.`);
          continue;
        }
        const pc = checkPair(e, s, i);
        if (pc.failed.includes("tid") || pc.failed.includes("form")) details.push(`${b.id}: ${pc.reasons.join(" ")}`);
      }
    }
    checks.push({
      id: "tid",
      label: "Inget pass bokas på en tid som inte passar initiativet",
      rule: "Facit",
      passed: details.length === 0,
      details: details.length ? details : ["Alla bokningar ligger på tider och i former som passar båda."],
    });
  }

  // 3. Innehåll
  {
    const details = result.bookings
      .filter((b) => {
        const e = emp.get(b.employeeId);
        const i = ini.get(b.initiativeId);
        return !e || !i || !i.needs.some((c) => e.categories.includes(c));
      })
      .map((b) => `${b.id}: erbjudandet matchar inte behovet.`);
    checks.push({
      id: "behov",
      label: "Det medarbetaren erbjuder passar det initiativet behöver",
      rule: "Fördelningsregel 4",
      passed: details.length === 0,
      details: details.length ? details : ["Varje bokning matchar ett behov hos initiativet."],
    });
  }

  // 4. Minst en timme
  {
    const details: string[] = [];
    for (const i of data.initiatives) {
      if ((got.get(i.id) ?? 0) > 0) continue;
      const possible = data.employees.some((e) => e.sessions.some((s) => checkPair(e, s, i).ok));
      if (possible) details.push(`${i.id} fick 0 h fast det fanns pass som passar.`);
    }
    const zero = data.initiatives.filter((i) => (got.get(i.id) ?? 0) === 0).map((i) => i.id);
    checks.push({
      id: "minst-en",
      label: "Varje initiativ får minst en timme om det går",
      rule: "Fördelningsregel 2",
      passed: details.length === 0,
      details: details.length
        ? details
        : zero.length
          ? [`${zero.join(", ")} fick 0 h, men inget pass passar dem.`]
          : ["Alla initiativ fick minst en timme."],
    });
  }

  // 5. Prioritet
  {
    const details: string[] = [];
    if (data.rules.prioritizeNoTimeLastMonth) {
      for (const b of result.bookings) {
        const n = ini.get(b.initiativeId);
        const e = emp.get(b.employeeId);
        if (!n || !e || isPriority(data, n)) continue;
        if ((got.get(n.id) ?? 0) <= 1) continue; // regel 2 går före
        if ((lockedHours.get(b.id) ?? 0) >= b.hours) {
          exempted.add(b.id);
          continue;
        }
        for (const part of b.sessions) {
          const s = sessionOf(e, part.sessionId);
          if (!s) continue;
          for (const p of data.initiatives) {
            if (p.id === n.id || !isPriority(data, p)) continue;
            if ((got.get(p.id) ?? 0) >= p.hoursWanted) continue;
            if (checkPair(e, s, p).ok) details.push(`${e.id}:s pass gick till ${n.id} fast ${p.id} (ingen tid förra månaden) kunde ha använt det.`);
          }
        }
      }
    }
    checks.push({
      id: "prioritet",
      label: "Initiativ som inte fick tid förra månaden går först",
      rule: "Fördelningsregel 3",
      passed: details.length === 0,
      details: details.length
        ? [...new Set(details)]
        : [
            "Ingen ny timme gick till ett initiativ som fick tid förra månaden när ett prioriterat initiativ kunde ha använt den.",
            ...(exempted.size
              ? [`Redan bekräftade bokningar flyttas inte vid återbud (lagets regel): ${[...exempted].join(", ")}.`]
              : []),
          ],
    });
  }

  // 6. Inget slösas
  {
    const details: string[] = [];
    for (const e of data.employees) {
      for (const s of e.sessions) {
        const used = result.bookings
          .flatMap((b) => b.sessions)
          .filter((p) => p.sessionId === s.id)
          .reduce((a, p) => a + p.hours, 0);
        if (used >= s.hours) continue;
        for (const i of data.initiatives) {
          if ((got.get(i.id) ?? 0) < i.hoursWanted && checkPair(e, s, i).ok) {
            details.push(`${s.id} har lediga timmar som ${i.id} kunde ha använt.`);
          }
        }
      }
    }
    checks.push({
      id: "inget-slosas",
      label: "Ingen timme som någon kan använda lämnas oanvänd",
      rule: "Lagets regel",
      passed: details.length === 0,
      details: details.length ? [...new Set(details)] : ["Alla lediga timmar är antingen reserv eller utan match."],
    });
  }

  // 7. Utan match flaggas
  {
    const flagged = result.employees.filter((e) => e.status === "nomatch" || e.status === "partial" || e.status === "reserve");
    const missing = flagged.filter((e) => e.free > 0 && e.explanation.length === 0).map((e) => e.employeeId);
    const noMatch = result.employees.filter((e) => e.status === "nomatch").map((e) => `${e.employeeId}: ${e.explanation.join(" ")}`);
    checks.push({
      id: "utan-match",
      label: "Timmar som inte passar någon flaggas i stället för att tvingas in",
      rule: "Facit",
      passed: missing.length === 0,
      details: missing.length ? missing.map((id) => `${id} har lediga timmar utan förklaring.`) : noMatch.length ? noMatch : ["Alla erbjudanden passade något initiativ."],
    });
  }

  // 8. Säkerhet: aldrig på tu man hand under 18, mentorskap 1:1 bara 18+
  {
    const details: string[] = [];
    for (const b of result.bookings) {
      const i = ini.get(b.initiativeId);
      if (!i || i.ageMin >= 18) continue;
      if (!b.safetyNotes.some((n) => n.includes("säkerhetsregel 1"))) details.push(`${b.id}: saknar krav på grupp eller ledare.`);
      if (b.category === "mentorskap" && !b.safetyNotes.some((n) => n.includes("säkerhetsregel 5"))) {
        details.push(`${b.id}: mentorskap med unga under 18 utan gruppkrav.`);
      }
    }
    checks.push({
      id: "tu-man-hand",
      label: "Unga under 18 träffar aldrig en medarbetare på tu man hand, mentorskap 1:1 bara från 18",
      rule: "Säkerhetsregel 1 och 5",
      passed: details.length === 0,
      details: details.length ? details : ["Alla bokningar med unga under 18 kräver grupp eller ledare från initiativet."],
    });
  }

  // 9. Säkerhet: plats och bokare
  {
    const details: string[] = [];
    for (const b of result.bookings) {
      const i = ini.get(b.initiativeId);
      if (!i || i.ageMin >= 18) continue;
      if (b.modes.includes("digital") && !b.safetyNotes.some((n) => n.includes("närvarande"))) {
        details.push(`${b.id}: digitalt möte med unga under 18 utan initiativet närvarande.`);
      }
    }
    for (const i of data.initiatives) {
      if (i.kind === "individual" && i.ageMin < 18) details.push(`${i.id}: under 18 får inte boka själv.`);
    }
    checks.push({
      id: "plats-bokare",
      label: "Under 18: initiativet bokar, mötet sker på arbetsplatsen eller digitalt med initiativet närvarande",
      rule: "Säkerhetsregel 2 och 4",
      passed: details.length === 0,
      details: details.length ? details : ["Alla bokningar för unga under 18 görs av ett initiativ och sker på tillåten plats."],
    });
  }

  // 10. Kontaktuppgifter
  {
    const text = JSON.stringify(result);
    const leaks = text.match(/[\w.+-]+@[\w-]+\.[\w.]+|\b0\d{1,3}[-\s]?\d{5,8}\b|\+46\d{6,10}/g) ?? [];
    checks.push({
      id: "kontakt",
      label: "Inga privata kontaktuppgifter delas via verktyget",
      rule: "Säkerhetsregel 3",
      passed: leaks.length === 0,
      details: leaks.length ? [`Hittade ${leaks.length} kontaktuppgift(er) i utdata.`] : ["Fördelningen innehåller inga telefonnummer eller e-postadresser."],
    });
  }

  // 11. Gruppstorlek
  {
    const details: string[] = [];
    const ok: string[] = [];
    for (const b of result.bookings) {
      const e = emp.get(b.employeeId);
      const i = ini.get(b.initiativeId);
      if (!e || !i || e.groupMax === null || e.groupMax >= i.youthCount) continue;
      if (b.warnings.length === 0) details.push(`${b.id}: gruppen är för stor men ingen varning visas.`);
      else ok.push(`${b.id}: ${b.warnings[0]}`);
    }
    checks.push({
      id: "grupp",
      label: "Grupper som är större än tillfället tillåter varnas",
      rule: "Facit",
      passed: details.length === 0,
      details: details.length ? details : ok.length ? ok : ["Alla grupper får plats vid sina tillfällen."],
    });
  }

  return checks;
}
