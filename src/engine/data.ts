// UI-data härledd från motorns testdata (src/engine/core/data.ts), som följer Excelfilen exakt.
import * as core from "./core";
import type { EmployeeOffer, FormatOption, InitiativeRequest, MeetingType } from "./types";

export const MEETING_TYPES: MeetingType[] = [
  "Intervjuträning",
  "Granska cv",
  "Studiebesök",
  "Jobbskuggning",
  "Mentorskap",
  "Frågor om kod",
  "Frågor om utbildning",
];

export const CATEGORY_TO_MEETING: Record<core.Category, MeetingType> = {
  intervju: "Intervjuträning",
  cv: "Granska cv",
  studiebesok: "Studiebesök",
  jobbskuggning: "Jobbskuggning",
  kod: "Frågor om kod",
  mentorskap: "Mentorskap",
  utbildning: "Frågor om utbildning",
};

export const MEETING_TO_CATEGORY: Record<MeetingType, core.Category> = {
  Intervjuträning: "intervju",
  "Granska cv": "cv",
  Studiebesök: "studiebesok",
  Jobbskuggning: "jobbskuggning",
  "Frågor om kod": "kod",
  Mentorskap: "mentorskap",
  "Frågor om utbildning": "utbildning",
};

export function modesToFormat(modes: core.Mode[]): FormatOption {
  const onsite = modes.includes("onsite");
  const digital = modes.includes("digital");
  if (onsite && digital) return "På plats eller digitalt";
  return digital ? "Digitalt" : "På plats";
}

export function formatToModes(format: FormatOption): core.Mode[] {
  if (format === "Digitalt") return ["digital"];
  if (format === "På plats") return ["onsite"];
  return ["onsite", "digital"];
}

export const INITIAL_EMPLOYEES: EmployeeOffer[] = core.EMPLOYEES.map((e) => ({
  id: e.id,
  companyAndRole: `${e.company}, ${e.role === e.role.toUpperCase() ? e.role : e.role.toLowerCase()}`,
  offers: e.categories.map((c) => CATEGORY_TO_MEETING[c]),
  offersDescription: e.offerText,
  hours: e.hours,
  availability: e.whenText,
  format: modesToFormat([...new Set(e.sessions.flatMap((s) => s.modes))]),
  maxGroupSize: e.groupMax,
  hasVenue: e.sessions.some((s) => s.modes.includes("onsite")),
  sessions: e.sessions,
}));

export const INITIAL_INITIATIVES: InitiativeRequest[] = core.INITIATIVES.map((i) => ({
  id: i.id,
  name: i.name,
  ageRange: `${i.ageMin}–${i.ageMax} år`,
  minAge: i.ageMin,
  maxAge: i.ageMax,
  youthCount: i.youthCount,
  needs: i.needs.map((c) => CATEGORY_TO_MEETING[c]),
  needsDescription: i.needsText,
  availability: i.availabilityText,
  requestedHours: i.hoursWanted,
  receivedTimeLastMonth: i.gotTimeLastMonth,
  bookedBy: i.kind === "initiative" ? "Initiativ" : "Ung själv (18+)",
  windows: i.windows,
}));

export const SAFETY_RULES: string[] = core.SAFETY_RULES;

export const ALLOCATION_RULES: string[] = core.ALLOCATION_RULES.map((r) =>
  r.source === "laget" ? `${r.text} (lagets regel)` : r.text,
);
