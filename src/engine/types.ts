import type { Change, Session, Window } from "./core/types";

export type MeetingType =
  | "Intervjuträning"
  | "Granska cv"
  | "Studiebesök"
  | "Jobbskuggning"
  | "Mentorskap"
  | "Frågor om kod"
  | "Frågor om utbildning";

export type FormatOption = "På plats" | "Digitalt" | "På plats eller digitalt";

export interface EmployeeOffer {
  id: string;
  companyAndRole: string;
  offers: MeetingType[];
  offersDescription: string;
  hours: number;
  availability: string;
  format: FormatOption;
  /** Max antal unga per tillfälle. null = ingen gräns. */
  maxGroupSize: number | null;
  hasVenue: boolean;
  /** Strukturerade pass. Saknas de tolkas `availability` automatiskt. */
  sessions?: Session[];
}

export interface InitiativeRequest {
  id: string;
  name: string;
  ageRange: string;
  minAge: number;
  maxAge?: number;
  youthCount: number;
  needs: MeetingType[];
  needsDescription: string;
  availability: string;
  requestedHours: number;
  receivedTimeLastMonth: boolean;
  bookedBy: "Initiativ" | "Ung själv (18+)";
  /** Strukturerade tider. Saknas de tolkas `availability` automatiskt. */
  windows?: Window[];
}

export interface Booking {
  id: string;
  employeeId: string;
  employeeLabel: string;
  initiativeId: string;
  initiativeName: string;
  meetingType: MeetingType;
  dayAndTime: string;
  format: FormatOption;
  hours: number;
  safetyNotes: string[];
  warnings: string[];
}

export interface UnallocatedItem {
  id: string;
  kind: "initiativ" | "medarbetare";
  status: "saknas" | "reserv" | "utan match";
  targetName: string;
  hours: number;
  reason: string;
  suggestion: string;
}

export interface AllocationCheck {
  id: string;
  title: string;
  rule: string;
  passed: boolean;
  explanation: string;
  details: string[];
}

export interface AllocationSummary {
  offeredHours: number;
  requestedHours: number;
  bookedHours: number;
  /** Önskade timmar som inte kunde mötas. */
  unmatchedHours: number;
  /** Erbjudna timmar som inget initiativ kan använda. */
  noMatchHours: number;
  /** Erbjudna timmar som passar någon men inte behövs nu – reserv vid återbud. */
  reserveHours: number;
}

export interface AllocationResult {
  summary: AllocationSummary;
  bookings: Booking[];
  unallocated: UnallocatedItem[];
  checks: AllocationCheck[];
  /** Varför ett initiativ inte fick allt det bad om. */
  initiativeNotes: Record<string, string[]>;
}

export interface AllocationInput {
  employees: EmployeeOffer[];
  initiatives: InitiativeRequest[];
  cancelledEmployeeIds?: string[];
}

export interface CancellationDiff {
  before: AllocationResult;
  after: AllocationResult;
  /** Ett meddelande per berörd part: vad som ställts in, vad som är nytt och hur det ser ut nu. */
  changes: Change[];
  affected: string[];
}
