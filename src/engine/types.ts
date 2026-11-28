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
  maxGroupSize: number;
  hasVenue: boolean;
}

export interface InitiativeRequest {
  id: string;
  name: string;
  ageRange: string;
  minAge: number;
  youthCount: number;
  needs: MeetingType[];
  needsDescription: string;
  availability: string;
  requestedHours: number;
  receivedTimeLastMonth: boolean;
  bookedBy: "Initiativ" | "Ung själv (18+)";
}

export interface Booking {
  id: string;
  employeeId: string;
  employeeLabel: string;
  initiativeId: string;
  initiativeName: string;
  meetingType: MeetingType;
  dayAndTime: string;
  format: "På plats" | "Digitalt";
  hours: number;
  safetyNotes: string[];
}

export interface UnallocatedItem {
  id: string;
  targetName: string;
  hours: number;
  reason: string;
  suggestion: string;
}

export interface AllocationCheck {
  id: string;
  title: string;
  passed: boolean;
  explanation: string;
}

export interface AllocationSummary {
  offeredHours: number;
  requestedHours: number;
  bookedHours: number;
  unmatchedHours: number;
}

export interface AllocationResult {
  summary: AllocationSummary;
  bookings: Booking[];
  unallocated: UnallocatedItem[];
  checks: AllocationCheck[];
}

export interface AllocationInput {
  employees: EmployeeOffer[];
  initiatives: InitiativeRequest[];
  cancelledEmployeeIds?: string[];
}