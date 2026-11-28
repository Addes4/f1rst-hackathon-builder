// Kontaktbanken – datamodell för fördelningsmotorn.
// Ren TypeScript utan beroenden: körs både i Vite/React och med `node --test`.

export type Day = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";
export type Mode = "onsite" | "digital";
export type Category =
  | "intervju"
  | "cv"
  | "studiebesok"
  | "jobbskuggning"
  | "kod"
  | "mentorskap"
  | "utbildning";

/** Ett bokningsbart pass (tillfälle) eller ett flexibelt timblock. */
export interface Session {
  id: string;
  /** Dagar passet kan ligga på. Fast pass = en dag, flexibelt = flera. */
  days: Day[];
  /** Tidsfönster (heltimmar, 0–24). */
  start: number;
  end: number;
  /** Medarbetarens timmar för passet, oavsett hur många unga som är med. */
  hours: number;
  modes: Mode[];
  flexible: boolean;
}

export interface Employee {
  id: string;
  company: string;
  role: string;
  offerText: string;
  categories: Category[];
  hours: number;
  whenText: string;
  sessions: Session[];
  /** Max antal unga per tillfälle, null = ingen gräns. */
  groupMax: number | null;
  accessibleVenue?: boolean;
  /** Satt när medarbetaren har lämnat återbud för månaden. */
  cancelled?: boolean;
}

/** När ett initiativ kan träffas. */
export interface Window {
  days: Day[];
  start: number;
  end: number;
  modes: Mode[];
}

export interface Initiative {
  id: string;
  /** initiative = förening m.m. (krävs under 18), individual = ung från 18 år som bokar själv. */
  kind: "initiative" | "individual";
  name: string;
  ageMin: number;
  ageMax: number;
  youthCount: number;
  needs: Category[];
  needsText: string;
  availabilityText: string;
  windows: Window[];
  hoursWanted: number;
  gotTimeLastMonth: boolean;
}

export interface RuleConfig {
  /** Fördelningsregel 2: varje initiativ får minst en timme om det går. */
  minOneHour: boolean;
  /** Fördelningsregel 3: initiativ som inte fick tid förra månaden går först. */
  prioritizeNoTimeLastMonth: boolean;
  /** Lagets regel: hellre ett tillfälle där hela gruppen får plats. */
  preferWholeGroup: boolean;
}

export interface Dataset {
  month: string;
  employees: Employee[];
  initiatives: Initiative[];
  rules: RuleConfig;
}

export interface Booking {
  id: string;
  employeeId: string;
  initiativeId: string;
  sessions: { sessionId: string; hours: number }[];
  hours: number;
  category: Category;
  modes: Mode[];
  timeLabel: string;
  safetyNotes: string[];
  warnings: string[];
}

export interface InitiativeSummary {
  initiativeId: string;
  wanted: number;
  got: number;
  bookingIds: string[];
  explanation: string[];
}

export type EmployeeStatus = "full" | "partial" | "reserve" | "nomatch" | "cancelled";

export interface EmployeeSummary {
  employeeId: string;
  offered: number;
  booked: number;
  free: number;
  status: EmployeeStatus;
  explanation: string[];
}

export interface Suggestion {
  text: string;
  employeeId?: string;
  initiativeId?: string;
}

export interface Totals {
  offered: number;
  wanted: number;
  booked: number;
  /** Timmar som inget initiativ kan använda (fel tid, fel innehåll). */
  noMatch: number;
  /** Timmar som passar någon men inte behövs just nu – reserv vid återbud. */
  reserve: number;
  unmet: number;
}

export interface AllocationResult {
  bookings: Booking[];
  initiatives: InitiativeSummary[];
  employees: EmployeeSummary[];
  suggestions: Suggestion[];
  totals: Totals;
}

export interface Check {
  id: string;
  label: string;
  rule: string;
  passed: boolean;
  details: string[];
}

export interface Change {
  partyId: string;
  partyType: "employee" | "initiative";
  kind: "removed" | "added" | "summary";
  text: string;
}

export interface CancellationOutcome {
  employeeId: string;
  /** Datan efter återbudet (medarbetaren markerad som cancelled). */
  data: Dataset;
  /** Bekräftade bokningar som behölls oförändrade. */
  locked: Booking[];
  before: AllocationResult;
  after: AllocationResult;
  changes: Change[];
  /** Id:n för alla berörda parter. */
  affected: string[];
}
