import { describe, expect, it } from "vitest";
import { ALL_PROFILES, EXAMPLE_PROFILE, MENTORS, SEED_EVENTS } from "./data";
import { canAttend, headline, scorePair, seatsLeft, suggestionsFor } from "./match";
import type { NetworkEvent, Profile } from "./types";

const me: Profile = { ...EXAMPLE_PROFILE, id: "me" };

describe("anonym matchning", () => {
  it("ger exakt 8 mentorer till en adept, sorterade på likhet", () => {
    const s = suggestionsFor(me, ALL_PROFILES);
    expect(s).toHaveLength(8);
    expect(s.every((x) => x.profile.role === "mentor")).toBe(true);
    for (let i = 1; i < s.length; i++) expect(s[i - 1]!.score).toBeGreaterThanOrEqual(s[i]!.score);
  });

  it("är deterministisk: samma profil ger samma förslag", () => {
    const a = suggestionsFor(me, ALL_PROFILES).map((x) => x.profile.id);
    const b = suggestionsFor({ ...me }, ALL_PROFILES).map((x) => x.profile.id);
    expect(a).toEqual(b);
  });

  it("finansprofilen från HHS får finansmentorer överst, med förklaring", () => {
    const top = suggestionsFor(me, ALL_PROFILES)[0]!;
    expect(top.profile.field).toBe("Finans");
    expect(top.reasons.some((r) => r.label.includes("Samma område"))).toBe(true);
  });

  it("visar en anonym rad utan namn eller kön: '23, HHS, finans'", () => {
    expect(headline(me)).toBe("23, HHS, finans");
    for (const p of ALL_PROFILES) {
      expect(Object.keys(p)).not.toContain("name");
      expect(Object.keys(p)).not.toContain("photo");
      expect(Object.keys(p)).not.toContain("gender");
      expect(JSON.stringify(p)).not.toMatch(/@|\+46|\b07\d{8}\b/);
    }
  });

  it("säkerhet: unga under 18 matchas bara med F1RST-kontrollerade mentorer", () => {
    const young: Profile = { ...me, age: 16 };
    const s = suggestionsFor(young, ALL_PROFILES);
    expect(s.length).toBeGreaterThan(0);
    expect(s.every((x) => x.profile.verified === true)).toBe(true);
    expect(s.every((x) => x.safetyNote !== null)).toBe(true);
  });

  it("en mentor får 8 adepter (eller alla som finns)", () => {
    const mentor = MENTORS[0]!;
    const s = suggestionsFor(mentor, ALL_PROFILES);
    expect(s.every((x) => x.profile.role === "adept")).toBe(true);
    expect(s.length).toBeGreaterThan(0);
  });

  it("poängen är begränsad till 0–100", () => {
    for (const m of MENTORS) {
      const { score } = scorePair(me, m);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });
});

describe("event", () => {
  const byId = (id: string) => SEED_EVENTS.find((e) => e.id === id) as NetworkEvent;

  it("HHS-event: HHS-student får anmäla sig, KTH-student får det inte", () => {
    expect(canAttend(byId("e01"), me).ok).toBe(true);
    const kth = canAttend(byId("e01"), { ...me, school: "KTH" });
    expect(kth.ok).toBe(false);
    expect(kth.reason).toContain("HHS");
  });

  it("åldersgräns och roll följs", () => {
    expect(canAttend(byId("e05"), { ...me, age: 17 }).ok).toBe(false);
    expect(canAttend(byId("e08"), me).ok).toBe(false);
    expect(canAttend(byId("e08"), { ...me, role: "mentor" }).ok).toBe(true);
  });

  it("utan profil går det inte att anmäla sig", () => {
    expect(canAttend(byId("e06"), null).ok).toBe(false);
  });

  it("platser kvar räknas och fullt event ger reservlista", () => {
    expect(seatsLeft(byId("e01"), false)).toBe(8);
    expect(seatsLeft(byId("e01"), true)).toBe(7);
    expect(seatsLeft(byId("e03"), false)).toBe(0);
  });
});
