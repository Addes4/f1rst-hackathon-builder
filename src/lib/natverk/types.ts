// Vägen in – datamodell. Profiler har medvetet inga fält för namn, foto, kön eller kontaktuppgifter.

export type Role = "adept" | "mentor";
export type MeetFormat = "Digitalt" | "På plats" | "Båda";

export const FIELDS = [
  "Finans",
  "Tech",
  "Juridik",
  "Konsult",
  "Marknadsföring",
  "Entreprenörskap",
  "Bygg & fastighet",
  "Vård & life science",
  "Industri & energi",
  "Handel",
  "Media & kultur",
  "Offentlig sektor",
] as const;
export type Field = (typeof FIELDS)[number];

export const SCHOOLS = [
  "HHS",
  "KTH",
  "SU",
  "Uppsala universitet",
  "Chalmers",
  "Lunds universitet",
  "Karolinska institutet",
  "Södertörns högskola",
  "Gymnasiet",
  "Yrkeshögskola",
  "Ingen eftergymnasial utbildning",
] as const;

export const HELP_OPTIONS = [
  "Fika och frågor",
  "Intervjuträning",
  "Cv och personligt brev",
  "Studiebesök",
  "Mentorskap över tid",
  "Tips om extrajobb",
  "Branschkontakter",
  "Studieval",
] as const;
export type Help = (typeof HELP_OPTIONS)[number];

export const BACKGROUND_TAGS = [
  "Första i familjen att plugga",
  "Behöver tjäna pengar nu",
  "Saknar kontakter i branschen",
  "Funktionsvariation",
  "Ny i Sverige",
  "Bytt bana",
] as const;
export type BackgroundTag = (typeof BACKGROUND_TAGS)[number];

export const LANGUAGES = ["Svenska", "Engelska", "Arabiska", "Somaliska", "Persiska", "Tigrinja", "Turkiska", "Spanska", "Polska", "Kurdiska"] as const;

export interface Profile {
  id: string;
  role: Role;
  age: number;
  school: string;
  program: string;
  field: Field;
  /** Sysselsättning utan arbetsgivare, t.ex. "Analytiker inom bank". */
  title: string;
  background: string;
  goals: string;
  experience: string;
  interests: string[];
  /** Adept: vad hen vill ha hjälp med. Mentor: vad hen erbjuder. */
  help: Help[];
  tags: BackgroundTag[];
  languages: string[];
  city: string;
  format: MeetFormat;
  /** Mentor: timmar per månad. */
  hoursPerMonth?: number;
  /** Mentor: områden hen helst hjälper till inom (utöver sitt eget). */
  wantsToHelp?: Field[];
  /** Vald anonym avatar (se avatars.ts). */
  avatar?: string;
  /** Mentor: typ av arbetsgivare, t.ex. "Storbank". Aldrig bolagsnamn. */
  employer?: string;
  /** Mentor: verifierad (bakgrundskontroll via arbetsgivaren), krävs för att träffa unga under 18. */
  verified?: boolean;
}

export type SwipeChoice = "like" | "pass";

export interface MatchReason {
  label: string;
  points: number;
}

export interface Suggestion {
  profile: Profile;
  score: number;
  reasons: MatchReason[];
  /** Simulerat svar från den andra sidan (seed-profilerna har redan swipat). */
  likesYouBack: boolean;
  safetyNote: string | null;
}

export type Restriction =
  | { kind: "alla" }
  | { kind: "skola"; school: string }
  | { kind: "alder"; min: number; max: number }
  | { kind: "roll"; role: Role };

export interface NetworkEvent {
  id: string;
  title: string;
  organizer: string;
  description: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  place: string;
  lat: number;
  lng: number;
  capacity: number;
  /** Antal anmälda utöver den inloggade användaren. */
  takenSeats: number;
  restriction: Restriction;
  createdByMe?: boolean;
}
