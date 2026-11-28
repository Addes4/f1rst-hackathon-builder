export type ProfileRole = "mentor" | "adept";
export type MeetingFormat = "På plats" | "Digitalt" | "Flexibelt";

export interface MentorProfile {
  id: string;
  anonymousCode: string;
  realName: string;
  verifiedByFirst: boolean;
  personality: string;
  educationAndExperience: string;
  ambitionsAndCareer: string;
  interests: string[];
  strengths: string;
  developmentAreas: string;
  mentorshipGoal: string;
  availability: string;
  hoursPerMonth: number;
  format: MeetingFormat;
  offersPaidOpportunities: boolean;
  accessibilityReady: boolean;
}

export interface MenteeProfile {
  id: string;
  anonymousCode: string;
  realName: string;
  age: number;
  verifiedByFirst: boolean;
  personality: string;
  educationAndExperience: string;
  ambitionsAndCareer: string;
  interests: string[];
  strengths: string;
  developmentAreas: string;
  mentorshipGoal: string;
  availability: string;
  format: MeetingFormat;
  needsPaidWorkNow: boolean;
  accessibilityNote: string;
}

export interface MatchPair {
  id: string;
  mentorId: string;
  menteeId: string;
  compatibilityScore: number;
  whyTheyMatch: string;
  sharedThemes: string[];
  status: "föreslagen" | "accepterad" | "ny_matchning_begärd";
  identitiesRevealed: boolean;
}

export interface MeetingPlan {
  meetingNumber: number;
  title: string;
  goal: string;
  timeBreakdown: string;
  agenda: string[];
  personalTopics: string[];
  discussionQuestions: string[];
  alternativeTopics: string[];
  tasksForNextMeeting: string[];
}

export interface FeedbackEntry {
  id: string;
  matchId: string;
  meetingNumber: number;
  submittedBy: ProfileRole;
  meetingRating: number;
  relevanceRating: number;
  matchFeeling: number;
  helpsReachGoals: boolean;
  nextMeetingWish: string;
  createdAt: string;
}

export interface BookingSlot {
  id: string;
  matchId: string;
  mentorId: string;
  menteeId: string;
  dateLabel: string;
  timeSlot: string;
  format: "På plats" | "Digitalt";
  safetyTags: string[];
  accessibilityTag?: string;
  status: "bokad" | "avbokad" | "omfördelad";
}