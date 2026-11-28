import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEMO_ADEPTS, DEMO_MENTORS } from "./demo";
import { SEED_EVENTS } from "./events";
import { explain, groupMatch, type GroupResult } from "./match";
import { buildOfficial, EMPTY_OVERRIDES, type OfficialOverrides, type OfficialState } from "./official";
import { buildPlan } from "./plan";
import type { AvatarConfig, EventSignup, Feedback, MatchExplanation, MentorshipPlan, NetworkEvent, Notice, Person, Role, Weights } from "./types";
import { DEFAULT_WEIGHTS } from "./types";

const KEY = "bridge_v1";

export type Decision = "accept" | "decline";

export interface PlanState {
  saved: Record<string, boolean>;
  custom: Record<number, string[]>;
  edits: Record<string, string>;
  done: Record<number, boolean>;
  lessons: string;
}

interface State {
  role: Role;
  adeptId: string;
  mentorId: string;
  initiativeId: string;
  overrides: OfficialOverrides;
  weights: Weights;
  profiles: Record<string, Partial<Person>>;
  avatars: Record<string, AvatarConfig>;
  decisions: Record<string, { adept?: Decision; mentor?: Decision }>;
  plans: Record<string, PlanState>;
  feedback: Record<string, Feedback[]>;
  notices: Notice[];
  networkBookings: { id: string; employeeId: string; initiativeId: string; hours: number; participants: number; by: string }[];
  createdEvents: NetworkEvent[];
  eventSignups: Record<string, EventSignup[]>;
}

const INITIAL: State = {
  role: "adept",
  adeptId: "A1",
  mentorId: "B1",
  initiativeId: "I1",
  overrides: EMPTY_OVERRIDES,
  weights: DEFAULT_WEIGHTS,
  profiles: {},
  avatars: {},
  decisions: {},
  plans: {},
  feedback: {},
  notices: [],
  networkBookings: [],
  createdEvents: [],
  eventSignups: {},
};

export const EMPTY_PLAN_STATE: PlanState = { saved: {}, custom: {}, edits: {}, done: {}, lessons: "" };

interface Ctx extends State {
  hydrated: boolean;
  official: OfficialState;
  events: NetworkEvent[];
  adepts: Person[];
  mentors: Person[];
  person: (id: string) => Person | undefined;
  group: GroupResult;
  matchFor: (personId: string) => { other: Person; ex: MatchExplanation } | null;
  pairKey: (adeptId: string, mentorId: string) => string;
  mutual: (adeptId: string, mentorId: string) => boolean;
  planFor: (adeptId: string, mentorId: string) => MentorshipPlan | null;
  set: <K extends keyof State>(key: K, value: State[K]) => void;
  update: (fn: (s: State) => State) => void;
  decide: (adeptId: string, mentorId: string, side: "adept" | "mentor", d: Decision) => void;
  notify: (to: string, text: string) => void;
  resetDemo: () => void;
}

const BridgeContext = createContext<Ctx | null>(null);

export function BridgeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(INITIAL);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) setState({ ...INITIAL, ...(JSON.parse(raw) as Partial<State>) });
    } catch {
      // ignoreras
    }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // ignoreras
    }
  }, [state, hydrated]);

  const official = useMemo(() => buildOfficial(state.overrides), [state.overrides]);
  const events = useMemo(() => [...SEED_EVENTS, ...state.createdEvents], [state.createdEvents]);

  const withEdits = (p: Person): Person => ({ ...p, ...(state.profiles[p.id] ?? {}), avatar: state.avatars[p.id] ?? p.avatar }) as Person;
  const adepts = useMemo(() => DEMO_ADEPTS.map(withEdits), [state.profiles, state.avatars]);
  const mentors = useMemo(() => DEMO_MENTORS.map(withEdits), [state.profiles, state.avatars]);
  const declined = useMemo(
    () => new Set(Object.entries(state.decisions).filter(([, d]) => d.adept === "decline" || d.mentor === "decline").map(([k]) => k)),
    [state.decisions],
  );
  const group = useMemo(() => groupMatch(adepts, mentors, state.weights, declined), [adepts, mentors, state.weights, declined]);

  const person = (id: string) => adepts.find((p) => p.id === id) ?? mentors.find((p) => p.id === id);
  const pairKey = (a: string, m: string) => `${a}:${m}`;

  const value: Ctx = {
    ...state,
    hydrated,
    official,
    events,
    adepts,
    mentors,
    person,
    group,
    matchFor: (id) => {
      const p = person(id);
      if (!p) return null;
      if (p.role === "adept") {
        const mid = group.pairs.get(id);
        const m = mid ? person(mid) : undefined;
        if (!m) return null;
        return { other: m, ex: explain(p, m, state.weights) };
      }
      const aid = [...group.pairs.entries()].find(([, m]) => m === id)?.[0];
      const a = aid ? person(aid) : undefined;
      if (!a) return null;
      return { other: a, ex: explain(a, p, state.weights) };
    },
    pairKey,
    mutual: (a, m) => state.decisions[pairKey(a, m)]?.adept === "accept" && state.decisions[pairKey(a, m)]?.mentor === "accept",
    planFor: (a, m) => {
      const ad = person(a);
      const me = person(m);
      if (!ad || !me) return null;
      return buildPlan(ad, me, state.weights, state.feedback[pairKey(a, m)] ?? []);
    },
    set: (key, v) => setState((s) => ({ ...s, [key]: v })),
    update: (fn) => setState(fn),
    decide: (a, m, side, d) =>
      setState((s) => {
        const k = pairKey(a, m);
        const cur = s.decisions[k] ?? {};
        return { ...s, decisions: { ...s.decisions, [k]: { ...cur, [side]: d } } };
      }),
    notify: (to, text) =>
      setState((s) => ({ ...s, notices: [{ id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, to, text, at: new Date().toISOString() }, ...s.notices].slice(0, 50) })),
    resetDemo: () => setState(INITIAL),
  };

  return <BridgeContext.Provider value={value}>{children}</BridgeContext.Provider>;
}

export function useBridge(): Ctx {
  const ctx = useContext(BridgeContext);
  if (!ctx) throw new Error("useBridge måste användas inom BridgeProvider");
  return ctx;
}
