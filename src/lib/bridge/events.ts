// Evenemang (N2: nätverksträffar, branschevent och yrkesmöten). Fiktiva demoevenemang i Stockholm.
import type { Initiative } from "@/engine/core";
import type { EventSignup, NetworkEvent, Person, Restriction } from "./types";

export const SEED_EVENTS: NetworkEvent[] = [
  {
    id: "e01", title: "Finansfika för förstagångsstudenter", organizer: "HHS Finance Society",
    description: "Avslappnad fika med folk från bank och revision. Ta med frågor, inte cv.",
    date: "2026-12-03", time: "17:00", place: "Handelshögskolan, Sveavägen 65",
    lat: 59.3421, lng: 18.0577, capacity: 30, takenSeats: 22, restriction: { kind: "skola", school: "HHS" },
  },
  {
    id: "e02", title: "Kodkväll och tech-mingel", organizer: "Kodklubben Husby",
    description: "Bygg något tillsammans med utvecklare från telekom och fintech. Pizza ingår.",
    date: "2026-12-05", time: "17:30", place: "Husby träff",
    lat: 59.4103, lng: 17.9262, capacity: 25, takenSeats: 9, restriction: { kind: "alder", min: 15, max: 25 },
  },
  {
    id: "e03", title: "Cv-verkstad med rekryterare", organizer: "Rinkeby bibliotek",
    description: "Rekryterare går igenom ditt cv på 15 minuter. Ingen tidigare erfarenhet krävs.",
    date: "2026-12-07", time: "13:00", place: "Rinkeby bibliotek",
    lat: 59.3881, lng: 17.9283, capacity: 20, takenSeats: 20, restriction: { kind: "alla" },
  },
  {
    id: "e04", title: "Juristträff: vägar in i juridiken", organizer: "Juristföreningen",
    description: "Advokater och bolagsjurister berättar hur de kom in. Frågestund efteråt.",
    date: "2026-12-09", time: "18:00", place: "Stockholms universitet, Frescati",
    lat: 59.3653, lng: 18.0582, capacity: 40, takenSeats: 18, restriction: { kind: "alder", min: 16, max: 30 },
  },
  {
    id: "e05", title: "Studiebesök på bygget", organizer: "Byggbolaget i Hammarby",
    description: "Följ med en platschef runt ett pågående bostadsbygge. Skyddsutrustning lånas ut.",
    date: "2026-12-10", time: "14:00", place: "Hammarby sjöstad",
    lat: 59.3036, lng: 18.1038, capacity: 12, takenSeats: 5, restriction: { kind: "alder", min: 18, max: 99 },
  },
  {
    id: "e06", title: "Entreprenörsfrukost", organizer: "Norrsken",
    description: "Frukost med grundare som startade utan kontakter eller kapital.",
    date: "2026-12-12", time: "08:30", place: "Norrsken House, Birger Jarlsgatan 57",
    lat: 59.3446, lng: 18.0646, capacity: 35, takenSeats: 14, restriction: { kind: "alla" },
  },
  {
    id: "e07", title: "KTH-mingel: tech och energi", organizer: "KTH Näringslivsgrupp",
    description: "Mingel med ingenjörer från energi, bygg och mjukvara. Endast för KTH-studenter.",
    date: "2026-12-04", time: "17:00", place: "KTH Campus Valhallavägen",
    lat: 59.3498, lng: 18.0707, capacity: 50, takenSeats: 31, restriction: { kind: "skola", school: "KTH" },
  },
  {
    id: "e08", title: "Introduktion för nya mentorer", organizer: "Meant2B",
    description: "För medarbetare som vill bli mentorer: säkerhetsregler, upplägg och det första mötet.",
    date: "2026-12-08", time: "17:30", place: "Kulturhuset, Sergels torg",
    lat: 59.3326, lng: 18.0649, capacity: 30, takenSeats: 12, restriction: { kind: "roll", role: "mentor" },
  },
];

export const SCHOOL_OPTIONS = ["HHS", "KTH", "SU", "Karolinska institutet", "Konstfack", "Uppsala universitet", "Chalmers", "Yrkeshögskola", "Gymnasiet"];

export function restrictionLabel(r: Restriction): string {
  switch (r.kind) {
    case "alla":
      return "Öppet för alla";
    case "skola":
      return `Endast ${r.school}-studenter`;
    case "alder":
      return r.max >= 99 ? `Från ${r.min} år` : `${r.min}–${r.max} år`;
    case "roll":
      return r.role === "mentor" ? "Endast mentorer" : "Endast adepter";
  }
}

export type Attendee = { kind: "person"; person: Person } | { kind: "initiative"; initiative: Initiative };

/** Vem får anmäla sig? Samma säkerhetsregel som i bokningarna: under 18 bokar aldrig själv. */
export function canAttend(event: NetworkEvent, who: Attendee | null): { ok: boolean; reason: string } {
  if (!who) return { ok: false, reason: "Välj en roll för att anmäla dig." };
  const r = event.restriction;
  if (who.kind === "person") {
    const p = who.person;
    if (p.age < 18) return { ok: false, reason: "Under 18 anmäler ditt initiativ dig, med en ansvarig ledare (säkerhetsregel 2)." };
    if (r.kind === "skola" && p.school !== r.school) return { ok: false, reason: `Bara för ${r.school}-studenter.${p.school ? ` Din profil: ${p.school}.` : ""}` };
    if (r.kind === "alder" && (p.age < r.min || p.age > r.max)) return { ok: false, reason: `Åldersgräns ${restrictionLabel(r)}. Du är ${p.age}.` };
    if (r.kind === "roll" && p.role !== r.role) return { ok: false, reason: `${restrictionLabel(r)}.` };
    return { ok: true, reason: restrictionLabel(r) };
  }
  const i = who.initiative;
  if (r.kind === "skola") return { ok: false, reason: `Gäller ${r.school}-studenter som anmäler sig själva.` };
  if (r.kind === "roll" && r.role === "mentor") return { ok: false, reason: "Endast mentorer." };
  if (r.kind === "alder" && (i.ageMin < r.min || i.ageMax > r.max)) return { ok: false, reason: `Åldersgräns ${restrictionLabel(r)}. Gruppen är ${i.ageMin}–${i.ageMax} år.` };
  return { ok: true, reason: `${restrictionLabel(r)}. ${i.ageMin < 18 ? "Ansvarig ledare från initiativet följer med." : ""}`.trim() };
}

export function seatsTaken(event: NetworkEvent, signups: EventSignup[]): number {
  return event.takenSeats + signups.filter((s) => s.status === "anmäld").reduce((a, s) => a + s.participants, 0);
}

export function seatsLeft(event: NetworkEvent, signups: EventSignup[]): number {
  return Math.max(0, event.capacity - seatsTaken(event, signups));
}
