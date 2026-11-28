// Testdata från Testdata_utmaning_4_Natverket.xlsx (allt påhittat), strukturerad för motorn.
import type { Category, Dataset, Day, Employee, Initiative, Mode, Session } from "./types.ts";

export const WEEKDAYS: Day[] = ["mon", "tue", "wed", "thu", "fri"];
export const ALL_DAYS: Day[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

export const DAY_LABEL: Record<Day, string> = {
  mon: "måndag",
  tue: "tisdag",
  wed: "onsdag",
  thu: "torsdag",
  fri: "fredag",
  sat: "lördag",
  sun: "söndag",
};

export const CATEGORY_LABEL: Record<Category, string> = {
  intervju: "Intervjuträning",
  cv: "Granska cv",
  studiebesok: "Studiebesök",
  jobbskuggning: "Jobbskuggning",
  kod: "Frågor om kod",
  mentorskap: "Mentorskap",
  utbildning: "Frågor om utbildning",
};

export const MODE_LABEL: Record<Mode, string> = {
  onsite: "på plats",
  digital: "digitalt",
};

/** Skapar `count` fasta pass med samma dag och tid. */
function fixed(empId: string, count: number, day: Day, start: number, end: number, modes: Mode[]): Session[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${empId}-${i + 1}`,
    days: [day],
    start,
    end,
    hours: end - start,
    modes,
    flexible: false,
  }));
}

/** Skapar `hours` flexibla entimmespass inom ett fönster. */
function flexible(empId: string, hours: number, days: Day[], start: number, end: number, modes: Mode[]): Session[] {
  return Array.from({ length: hours }, (_, i) => ({
    id: `${empId}-${i + 1}`,
    days,
    start,
    end,
    hours: 1,
    modes,
    flexible: true,
  }));
}

export const EMPLOYEES: Employee[] = [
  {
    id: "M1", company: "Bank", role: "Rekryterare", offerText: "Intervjuträning",
    categories: ["intervju"], hours: 4, whenText: "Tisdagar 16–17, fyra tillfällen",
    sessions: fixed("M1", 4, "tue", 16, 17, ["onsite"]), groupMax: null,
  },
  {
    id: "M2", company: "Byggbolag", role: "Platschef", offerText: "Studiebesök, grupp om högst 6",
    categories: ["studiebesok"], hours: 2, whenText: "Torsdag 14–16, ett tillfälle",
    sessions: fixed("M2", 1, "thu", 14, 16, ["onsite"]), groupMax: 6,
  },
  {
    id: "M3", company: "Telekom", role: "Utvecklare", offerText: "Frågor om att jobba med kod, digitalt",
    categories: ["kod"], hours: 3, whenText: "Onsdagar 17–18, tre tillfällen",
    sessions: fixed("M3", 3, "wed", 17, 18, ["digital"]), groupMax: null,
  },
  {
    id: "M4", company: "Fastighetsbolag", role: "Förvaltare", offerText: "Studiebesök och jobbskuggning",
    categories: ["studiebesok", "jobbskuggning"], hours: 4, whenText: "Måndagar 10–12, två tillfällen",
    sessions: fixed("M4", 2, "mon", 10, 12, ["onsite"]), groupMax: null,
  },
  {
    id: "M5", company: "Läkemedelsbolag", role: "Kemist", offerText: "Labbesök (ett slags studiebesök), grupp om högst 4",
    categories: ["studiebesok"], hours: 2, whenText: "Fredag 13–15, ett tillfälle",
    sessions: fixed("M5", 1, "fri", 13, 15, ["onsite"]), groupMax: 4,
  },
  {
    id: "M6", company: "Bank", role: "Ekonom", offerText: "Mentorskap",
    categories: ["mentorskap"], hours: 3, whenText: "Valfri kväll efter 18, på plats eller digitalt",
    sessions: flexible("M6", 3, ALL_DAYS, 18, 22, ["onsite", "digital"]), groupMax: null,
  },
  {
    id: "M7", company: "Energibolag", role: "Elektriker", offerText: "Studiebesök",
    categories: ["studiebesok"], hours: 2, whenText: "Tisdag 10–12, ett tillfälle",
    sessions: fixed("M7", 1, "tue", 10, 12, ["onsite"]), groupMax: null,
  },
  {
    id: "M8", company: "Konsultbolag", role: "HR", offerText: "Granska cv och personligt brev",
    categories: ["cv"], hours: 4, whenText: "Digitalt, valfri tid",
    sessions: flexible("M8", 4, ALL_DAYS, 8, 21, ["digital"]), groupMax: null,
  },
  {
    id: "M9", company: "Försäkringsbolag", role: "Jurist", offerText: "Frågor om att plugga juridik",
    categories: ["utbildning"], hours: 2, whenText: "Onsdagar 12–13, två tillfällen",
    sessions: fixed("M9", 2, "wed", 12, 13, ["onsite"]), groupMax: null,
  },
  {
    id: "M10", company: "Handel", role: "Butikschef", offerText: "Intervjuträning och studiebesök",
    categories: ["intervju", "studiebesok"], hours: 3, whenText: "Lördagar 10–11, tre tillfällen",
    sessions: fixed("M10", 3, "sat", 10, 11, ["onsite"]), groupMax: null,
  },
];

const ANY: Mode[] = ["onsite", "digital"];

export const INITIATIVES: Initiative[] = [
  {
    id: "I1", kind: "initiative", name: "Läxhjälpsförening", ageMin: 13, ageMax: 16, youthCount: 8,
    needs: ["studiebesok"], needsText: "Studiebesök",
    availabilityText: "Vardagar efter 15 och lördagar",
    windows: [
      { days: WEEKDAYS, start: 15, end: 21, modes: ANY },
      { days: ["sat"], start: 8, end: 20, modes: ANY },
    ],
    hoursWanted: 6, gotTimeLastMonth: false,
  },
  {
    id: "I2", kind: "initiative", name: "Idrottsförening med jobbprogram", ageMin: 15, ageMax: 19, youthCount: 12,
    needs: ["intervju", "cv"], needsText: "Intervjuträning, cv",
    availabilityText: "Vardagar efter 16 och digitalt",
    windows: [{ days: WEEKDAYS, start: 16, end: 21, modes: ANY }],
    hoursWanted: 8, gotTimeLastMonth: true,
  },
  {
    id: "I3", kind: "initiative", name: "Mentorprogram för gymnasieelever", ageMin: 17, ageMax: 19, youthCount: 6,
    needs: ["mentorskap", "utbildning"], needsText: "Mentorskap, frågor om utbildning",
    availabilityText: "Kvällar efter 18 och digitalt",
    windows: [{ days: ALL_DAYS, start: 18, end: 22, modes: ANY }],
    hoursWanted: 6, gotTimeLastMonth: false,
  },
  {
    id: "I4", kind: "initiative", name: "Kodklubb", ageMin: 16, ageMax: 20, youthCount: 10,
    needs: ["kod", "studiebesok"], needsText: "Frågor om kod, studiebesök",
    availabilityText: "Onsdagar och torsdagar efter 16, lördagar",
    windows: [
      { days: ["wed", "thu"], start: 16, end: 21, modes: ANY },
      { days: ["sat"], start: 8, end: 20, modes: ANY },
    ],
    hoursWanted: 5, gotTimeLastMonth: true,
  },
  {
    id: "I5", kind: "initiative", name: "Introduktionsprogram för unga vuxna", ageMin: 19, ageMax: 25, youthCount: 8,
    needs: ["intervju", "cv", "mentorskap", "studiebesok"], needsText: "Intervjuträning, cv, mentorskap, studiebesök",
    availabilityText: "Vardagar 09–18, och kvällar digitalt",
    windows: [
      { days: WEEKDAYS, start: 9, end: 18, modes: ANY },
      { days: ALL_DAYS, start: 18, end: 22, modes: ["digital"] },
    ],
    hoursWanted: 8, gotTimeLastMonth: false,
  },
];

export const SEED: Dataset = {
  month: "mars",
  employees: EMPLOYEES,
  initiatives: INITIATIVES,
  rules: { minOneHour: true, prioritizeNoTimeLastMonth: true, preferWholeGroup: true },
};

export const SAFETY_RULES: string[] = [
  "En ung person under 18 träffar aldrig en medarbetare på tu man hand. Mötet sker i grupp, eller med en ledare från initiativet på plats.",
  "För den som är under 18 bokar ett initiativ, till exempel en förening. Från 18 år bokar den unga själv.",
  "Medarbetaren och den unga får inte varandras privata kontaktuppgifter via verktyget.",
  "För den som är under 18 sker mötet på arbetsplatsen, hos initiativet eller digitalt med initiativet närvarande.",
  "Mentorskap på tu man hand bara för den som har fyllt 18.",
];

export const ALLOCATION_RULES: { text: string; source: "forumet" | "laget" }[] = [
  { text: "En medarbetare ger aldrig mer tid än hen har erbjudit.", source: "forumet" },
  { text: "Varje initiativ får minst en timme om det går.", source: "forumet" },
  { text: "Initiativ som inte fick tid förra månaden går först.", source: "forumet" },
  { text: "Det medarbetaren erbjuder ska passa det initiativet behöver.", source: "forumet" },
  { text: "Ingen timme som någon kan använda lämnas oanvänd: flest bokade timmar går före allt annat utom säkerheten.", source: "laget" },
  { text: "Bland lika prioriterade initiativ sprids timmarna jämnt.", source: "laget" },
  { text: "Hellre ett tillfälle där hela gruppen får plats.", source: "laget" },
  { text: "Vid återbud flyttas inga redan bekräftade bokningar. Bara lediga timmar fördelas om.", source: "laget" },
];
