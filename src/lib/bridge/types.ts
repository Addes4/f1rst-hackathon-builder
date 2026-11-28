// Meant2B – datamodeller för demoprofiler, avatarer, matchning, mötesplaner och feedback.
// Demodatan är fiktiv och hålls helt åtskild från den officiella Excel-datan (src/engine/core/data.ts).
import type { Day } from "@/engine/core";

export type Role = "adept" | "mentor" | "initiativ" | "admin";
export type MeetFormat = "digitalt" | "på plats" | "båda";

export const COMM_STYLES = ["Rak och konkret", "Lugn och reflekterande", "Strukturerad med tydlig agenda", "Spontan och nyfiken", "Skriftlig förberedelse"] as const;
export type CommStyle = (typeof COMM_STYLES)[number];

export const ACCESS_NEEDS = ["Digitala möten", "Tillgänglig lokal", "Textbaserade förberedelser", "Kortare möten (60 min)", "Flexibla tider", "Pauser under mötet", "Agendan i förväg"] as const;
export type AccessNeed = (typeof ACCESS_NEEDS)[number];

export const HELP_TAGS = ["Intervjuträning", "Cv och personligt brev", "Studieval", "Branschkontakter", "Extrajobb", "Starta eget", "Karriärval", "Praktik"] as const;

export interface AvailabilitySlot {
  days: Day[];
  start: number;
  end: number;
  digitalOnly?: boolean;
}

export interface AvatarConfig {
  shape: number;
  palette: number;
  expression: number;
  pattern: number;
  background: number;
  detail: number;
  accessory: number;
  style: number;
}

export interface Person {
  id: string;
  /** Anonymt id som visas under matchningen, t.ex. "M-4K7". */
  anonId: string;
  role: "adept" | "mentor";
  /** Fiktivt namn. Visas aldrig under matchningen och skickas aldrig till matchningsmotorn. */
  name: string;
  /** Hanteras av regelmotorn för säkerhet, inte av matchningen. */
  age: number;
  description: string;
  education: string;
  experience: string;
  currentRole?: string;
  industry?: string;
  journey?: string;
  ambitions: string;
  careerGoals: string;
  industries: string[];
  interests: string[];
  /** Adept: vill lära sig. Mentor: kompetenser. */
  learn: string[];
  /** Adept: behöver hjälp med. Mentor: kan hjälpa med. */
  help: string[];
  strengths?: string;
  devAreas?: string;
  commStyle: CommStyle[];
  hopes?: string;
  motivation?: string;
  availability: AvailabilitySlot[];
  format: MeetFormat;
  access: AccessNeed[];
  needsPaidJob?: boolean;
  /** Mentor: max timmar för hela programmet. */
  maxHours?: number;
  activities?: string[];
  verified?: boolean;
  /** Skola, används bara för evenemang som är öppna för en viss skola. */
  school?: string;
  avatar: AvatarConfig;
}

export interface Weights {
  ambition: number;
  experience: number;
  interests: number;
  communication: number;
}

export const DEFAULT_WEIGHTS: Weights = { ambition: 35, experience: 30, interests: 20, communication: 15 };

export interface MatchExplanation {
  adeptId: string;
  mentorId: string;
  score: number;
  parts: { key: keyof Weights; label: string; value: number }[];
  sharedInterests: string[];
  sharedAmbitions: string[];
  complements: string[];
  devAreas: string[];
  times: string[];
  goals: string[];
  text: string;
  feasible: boolean;
  blockers: string[];
}

export interface PlanMeeting {
  index: number;
  title: string;
  goal: string;
  minutes: number;
  agenda: { label: string; minutes: number }[];
  topics: { id: string; text: string }[];
  questions: string[];
  alternatives: { id: string; text: string }[];
  preparation: string[];
  tasks: string[];
  outcome: string;
}

export interface MentorshipPlan {
  pairKey: string;
  source: "regelbaserad";
  meetings: PlanMeeting[];
  notes: string[];
}

export interface Feedback {
  meeting: number;
  rating: number;
  relevance: number;
  match: number;
  nextWish: string;
  closerToGoals: boolean;
  at: string;
}

export interface Notice {
  id: string;
  to: string;
  text: string;
  at: string;
}

export type Restriction =
  | { kind: "alla" }
  | { kind: "skola"; school: string }
  | { kind: "alder"; min: number; max: number }
  | { kind: "roll"; role: "adept" | "mentor" };

export interface NetworkEvent {
  id: string;
  title: string;
  organizer: string;
  description: string;
  date: string;
  time: string;
  place: string;
  lat: number;
  lng: number;
  capacity: number;
  /** Platser som redan var tagna innan demon startade. */
  takenSeats: number;
  restriction: Restriction;
  createdByMe?: boolean;
}

export type SignupStatus = "anmäld" | "reserv";

export interface EventSignup {
  /** Personens eller initiativets id. */
  by: string;
  participants: number;
  status: SignupStatus;
}
