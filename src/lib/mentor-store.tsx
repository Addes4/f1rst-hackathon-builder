import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  INITIAL_BOOKINGS,
  INITIAL_MATCHES,
  INITIAL_MENTEES,
  INITIAL_MENTORS,
  INITIAL_PROGRAM,
} from "./mentor-data";
import type {
  BookingSlot,
  FeedbackEntry,
  MatchPair,
  MeetingPlan,
  MenteeProfile,
  MentorProfile,
} from "./mentor-types";

const STORAGE_KEY = "first_mentor_ai_v1";

interface StoredMentorState {
  mentors: MentorProfile[];
  mentees: MenteeProfile[];
  matches: MatchPair[];
  activeMatchId: string;
  programByMatch: Record<string, MeetingPlan[]>;
  feedback: FeedbackEntry[];
  bookings: BookingSlot[];
}

interface MentorContextValue {
  mentors: MentorProfile[];
  mentees: MenteeProfile[];
  matches: MatchPair[];
  activeMatchId: string;
  setActiveMatchId: (id: string) => void;
  programByMatch: Record<string, MeetingPlan[]>;
  feedback: FeedbackEntry[];
  bookings: BookingSlot[];
  addMentor: (mentor: Omit<MentorProfile, "id" | "anonymousCode" | "verifiedByFirst">) => MentorProfile;
  addMentee: (mentee: Omit<MenteeProfile, "id" | "anonymousCode" | "verifiedByFirst">) => MenteeProfile;
  upsertMatch: (match: MatchPair) => void;
  acceptMatch: (matchId: string) => void;
  toggleRevealIdentities: (matchId: string) => void;
  requestRematch: (matchId: string) => void;
  setProgramForMatch: (matchId: string, plans: MeetingPlan[]) => void;
  addFeedback: (entry: Omit<FeedbackEntry, "id" | "createdAt">) => void;
  cancelAndReallocateBooking: (bookingId: string) => string;
}

const MentorContext = createContext<MentorContextValue | null>(null);

export function MentorProvider({ children }: { children: ReactNode }) {
  const [mentors, setMentors] = useState<MentorProfile[]>(INITIAL_MENTORS);
  const [mentees, setMentees] = useState<MenteeProfile[]>(INITIAL_MENTEES);
  const [matches, setMatches] = useState<MatchPair[]>(INITIAL_MATCHES);
  const [activeMatchId, setActiveMatchId] = useState<string>(INITIAL_MATCHES[0]?.id ?? "");
  const [programByMatch, setProgramByMatch] = useState<Record<string, MeetingPlan[]>>({
    "MATCH-1": INITIAL_PROGRAM,
  });
  const [feedback, setFeedback] = useState<FeedbackEntry[]>([]);
  const [bookings, setBookings] = useState<BookingSlot[]>(INITIAL_BOOKINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoredMentorState>;
        if (Array.isArray(parsed.mentors)) setMentors(parsed.mentors);
        if (Array.isArray(parsed.mentees)) setMentees(parsed.mentees);
        if (Array.isArray(parsed.matches)) setMatches(parsed.matches);
        if (typeof parsed.activeMatchId === "string") setActiveMatchId(parsed.activeMatchId);
        if (parsed.programByMatch && typeof parsed.programByMatch === "object") {
          setProgramByMatch(parsed.programByMatch);
        }
        if (Array.isArray(parsed.feedback)) setFeedback(parsed.feedback);
        if (Array.isArray(parsed.bookings)) setBookings(parsed.bookings);
      }
    } catch {
      // Ignorera trasig lokal lagring
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredMentorState = {
        mentors,
        mentees,
        matches,
        activeMatchId,
        programByMatch,
        feedback,
        bookings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorera lagringsfel
    }
  }, [mentors, mentees, matches, activeMatchId, programByMatch, feedback, bookings, hydrated]);

  const addMentor = (data: Omit<MentorProfile, "id" | "anonymousCode" | "verifiedByFirst">) => {
    const num = mentors.length + 1;
    const created: MentorProfile = {
      ...data,
      id: `M${num}`,
      anonymousCode: `Mentor #A${40 + num}`,
      verifiedByFirst: true,
    };
    setMentors((prev) => [...prev, created]);
    return created;
  };

  const addMentee = (data: Omit<MenteeProfile, "id" | "anonymousCode" | "verifiedByFirst">) => {
    const num = mentees.length + 1;
    const created: MenteeProfile = {
      ...data,
      id: `B${num}`,
      anonymousCode: `Adept #B${25 + num}`,
      verifiedByFirst: true,
    };
    setMentees((prev) => [...prev, created]);
    return created;
  };

  const upsertMatch = (match: MatchPair) => {
    setMatches((prev) => {
      const exists = prev.some((m) => m.id === match.id);
      return exists ? prev.map((m) => (m.id === match.id ? match : m)) : [match, ...prev];
    });
    setActiveMatchId(match.id);
  };

  const acceptMatch = (matchId: string) => {
    setMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, status: "accepterad" } : m)),
    );
    setActiveMatchId(matchId);
  };

  const toggleRevealIdentities = (matchId: string) => {
    setMatches((prev) =>
      prev.map((m) =>
        m.id === matchId ? { ...m, identitiesRevealed: !m.identitiesRevealed } : m,
      ),
    );
  };

  const requestRematch = (matchId: string) => {
    setMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, status: "ny_matchning_begärd" } : m)),
    );
  };

  const setProgramForMatch = (matchId: string, plans: MeetingPlan[]) => {
    setProgramByMatch((prev) => ({ ...prev, [matchId]: plans }));
  };

  const addFeedback = (entry: Omit<FeedbackEntry, "id" | "createdAt">) => {
    const created: FeedbackEntry = {
      ...entry,
      id: `FB-${Date.now()}`,
      createdAt: new Date().toLocaleDateString("sv-SE"),
    };
    setFeedback((prev) => [created, ...prev]);
  };

  const cancelAndReallocateBooking = (bookingId: string): string => {
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return "Kunde inte hitta bokningen.";

    const replacementMentor = mentors.find(
      (m) =>
        m.id !== target.mentorId &&
        !bookings.some(
          (b) => b.status === "bokad" && b.mentorId === m.id && b.dateLabel === target.dateLabel && b.timeSlot === target.timeSlot,
        ),
    );

    if (!replacementMentor) {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: "avbokad" } : b)),
      );
      return "Tiden avbokades. Ingen annan mentor var ledig på samma slottid.";
    }

    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? { ...b, mentorId: replacementMentor.id, status: "omfördelad" }
          : b,
      ),
    );
    return `Avbokningen omfördelades automatiskt till ${replacementMentor.anonymousCode} utan dubbelbokning.`;
  };

  return (
    <MentorContext.Provider
      value={{
        mentors,
        mentees,
        matches,
        activeMatchId,
        setActiveMatchId,
        programByMatch,
        feedback,
        bookings,
        addMentor,
        addMentee,
        upsertMatch,
        acceptMatch,
        toggleRevealIdentities,
        requestRematch,
        setProgramForMatch,
        addFeedback,
        cancelAndReallocateBooking,
      }}
    >
      {children}
    </MentorContext.Provider>
  );
}

export function useMentorStore() {
  const ctx = useContext(MentorContext);
  if (!ctx) throw new Error("useMentorStore måste användas inom MentorProvider");
  return ctx;
}