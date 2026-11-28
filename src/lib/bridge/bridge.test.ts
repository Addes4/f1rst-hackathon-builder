import { describe, expect, it } from "vitest";
import { DEMO_ADEPTS, DEMO_MENTORS } from "./demo";
import { explain, groupMatch, mentorSeats, sanitize } from "./match";
import { buildPlan } from "./plan";
import { DEFAULT_WEIGHTS } from "./types";

const A = (id: string) => DEMO_ADEPTS.find((p) => p.id === id)!;
const M = (id: string) => DEMO_MENTORS.find((p) => p.id === id)!;

describe("anonym matchning", () => {
  it("blindtest: samma relevanta info med annat namn, avatar och ålder ger samma poäng", () => {
    const a = A("A1");
    const twin = { ...a, id: "X", name: "Helt Annat Namn", anonId: "A-XXX", age: 30, avatar: { ...a.avatar, palette: 5, shape: 4 } };
    for (const m of DEMO_MENTORS) expect(explain(twin, m, DEFAULT_WEIGHTS).score).toBe(explain(a, m, DEFAULT_WEIGHTS).score);
  });

  it("förstår närliggande begrepp: digitala produkter ↔ tekniskt entreprenörskap", () => {
    const ex = explain(A("A1"), M("B1"), DEFAULT_WEIGHTS);
    expect(ex.score).toBeGreaterThanOrEqual(60);
    expect(ex.sharedAmbitions.length).toBeGreaterThan(0);
  });

  it("namn och kontaktuppgifter tvättas ur fritext", () => {
    expect(sanitize("Jag heter Amir, mejla amir@test.se eller ring 0701234567", "Amir Nasser")).not.toMatch(/Amir|@|0701/);
  });

  it("gruppen optimeras: populär mentor överbokas inte och alla genomförbara får en mentor", () => {
    const g = groupMatch(DEMO_ADEPTS, DEMO_MENTORS, DEFAULT_WEIGHTS, new Set());
    for (const m of DEMO_MENTORS) expect([...g.pairs.values()].filter((x) => x === m.id).length).toBeLessThanOrEqual(mentorSeats(m));
    expect(g.pairs.get("A1")).toBe("B1");
    expect(g.pairs.has("A7")).toBe(false); // utmärkt match men inga gemensamma tider
    expect(g.pairs.has("A8")).toBe(false); // under 18: inget individuellt mentorskap
  });

  it("två adepter konkurrerar om samma mentor med en plats", () => {
    const g = groupMatch(DEMO_ADEPTS, DEMO_MENTORS, DEFAULT_WEIGHTS, new Set());
    const b2 = [...g.pairs.entries()].filter(([, m]) => m === "B2");
    expect(b2.length).toBe(1);
    expect(g.pairs.get("A3")).toBe("B6"); // behöver betalt jobb, får mentorn som rekryterar
  });

  it("avböjd matchning ger ett nytt förslag", () => {
    const g = groupMatch(DEMO_ADEPTS, DEMO_MENTORS, DEFAULT_WEIGHTS, new Set(["A1:B1"]));
    expect(g.pairs.get("A1")).not.toBe("B1");
  });
});

describe("mentorskapsplan", () => {
  it("olika par får tydligt olika planer", () => {
    const p1 = buildPlan(A("A1"), M("B1"), DEFAULT_WEIGHTS);
    const p2 = buildPlan(A("A3"), M("B6"), DEFAULT_WEIGHTS);
    expect(p1.meetings).toHaveLength(3);
    expect(p1.meetings[1]!.title).not.toBe(p2.meetings[1]!.title);
    expect(p2.meetings[1]!.title).toContain("anställd");
  });

  it("tillgänglighetsbehov ger paus och skriftliga förberedelser, inte lägre poäng", () => {
    const p = buildPlan(A("A5"), M("B4"), DEFAULT_WEIGHTS);
    expect(p.meetings[0]!.agenda.some((a) => a.label === "Paus")).toBe(true);
    const without = { ...A("A5"), access: [] };
    expect(explain(A("A5"), M("B4"), DEFAULT_WEIGHTS).score).toBe(explain(without, M("B4"), DEFAULT_WEIGHTS).score);
  });

  it("feedback flyttar önskemål till nästa möte", () => {
    const p = buildPlan(A("A1"), M("B1"), DEFAULT_WEIGHTS, [{ meeting: 1, rating: 4, relevance: 2, match: 4, nextWish: "Prissättning av konsulttjänster", closerToGoals: true, at: "" }]);
    expect(p.meetings[1]!.topics[0]!.text).toContain("Prissättning");
  });

  it("planen hittar inte på: varje ämne bygger på profiltext", () => {
    const p = buildPlan(A("A2"), M("B2"), DEFAULT_WEIGHTS);
    expect(JSON.stringify(p)).toContain("investment banking");
  });
});
