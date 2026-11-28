import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ALL_PROFILES, SEED_EVENTS } from "./data";
import { suggestionsFor } from "./match";
import type { NetworkEvent, Profile, Suggestion, SwipeChoice } from "./types";

const STORAGE_KEY = "f1rst_natverk_v1";

export type SignupStatus = "anmäld" | "reserv";

interface State {
  profile: Profile | null;
  swipes: Record<string, SwipeChoice>;
  messages: Record<string, string>;
  createdEvents: NetworkEvent[];
  signups: Record<string, SignupStatus>;
}

const EMPTY: State = { profile: null, swipes: {}, messages: {}, createdEvents: [], signups: {} };

interface Ctx extends State {
  hydrated: boolean;
  suggestions: Suggestion[];
  matches: Suggestion[];
  events: NetworkEvent[];
  saveProfile: (p: Omit<Profile, "id">) => void;
  swipe: (profileId: string, choice: SwipeChoice) => void;
  resetSwipes: () => void;
  sendMessage: (profileId: string, text: string) => void;
  createEvent: (e: Omit<NetworkEvent, "id" | "takenSeats" | "createdByMe">) => NetworkEvent;
  toggleSignup: (eventId: string) => SignupStatus | null;
  resetAll: () => void;
}

const NatverkContext = createContext<Ctx | null>(null);

export function NatverkProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(EMPTY);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setState({ ...EMPTY, ...(JSON.parse(raw) as Partial<State>) });
    } catch {
      // trasig lagring ignoreras
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // lagringsfel ignoreras
    }
  }, [state, hydrated]);

  const suggestions = useMemo(
    () => (state.profile ? suggestionsFor(state.profile, ALL_PROFILES) : []),
    [state.profile],
  );
  const matches = useMemo(
    () => suggestions.filter((s) => state.swipes[s.profile.id] === "like" && s.likesYouBack),
    [suggestions, state.swipes],
  );
  const events = useMemo(() => [...SEED_EVENTS, ...state.createdEvents], [state.createdEvents]);

  const value: Ctx = {
    ...state,
    hydrated,
    suggestions,
    matches,
    events,
    saveProfile: (p) =>
      setState((s) => ({
        ...s,
        profile: { ...p, id: "me" },
        // nya svar ger nya förslag
        swipes: {},
      })),
    swipe: (profileId, choice) => setState((s) => ({ ...s, swipes: { ...s.swipes, [profileId]: choice } })),
    resetSwipes: () => setState((s) => ({ ...s, swipes: {} })),
    sendMessage: (profileId, text) => setState((s) => ({ ...s, messages: { ...s.messages, [profileId]: text } })),
    createEvent: (e) => {
      const created: NetworkEvent = { ...e, id: `egen-${Date.now()}`, takenSeats: 0, createdByMe: true };
      setState((s) => ({ ...s, createdEvents: [...s.createdEvents, created] }));
      return created;
    },
    toggleSignup: (eventId) => {
      const event = events.find((e) => e.id === eventId);
      if (!event) return null;
      if (state.signups[eventId]) {
        setState((s) => {
          const next = { ...s.signups };
          delete next[eventId];
          return { ...s, signups: next };
        });
        return null;
      }
      const status: SignupStatus = event.takenSeats < event.capacity ? "anmäld" : "reserv";
      setState((s) => ({ ...s, signups: { ...s.signups, [eventId]: status } }));
      return status;
    },
    resetAll: () => setState(EMPTY),
  };

  return <NatverkContext.Provider value={value}>{children}</NatverkContext.Provider>;
}

export function useNatverk(): Ctx {
  const ctx = useContext(NatverkContext);
  if (!ctx) throw new Error("useNatverk måste användas inom NatverkProvider");
  return ctx;
}
