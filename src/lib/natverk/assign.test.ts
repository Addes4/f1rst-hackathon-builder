import { describe, expect, it } from "vitest";
import { assignMentors, buildCohort, mentorCapacity } from "./assign";
import { ALL_PROFILES, EXAMPLE_PROFILE, MENTORS } from "./data";
import { suggestionsFor } from "./match";
import type { Profile } from "./types";

const me: Profile = { ...EXAMPLE_PROFILE, id: "me" };
const myMatches = suggestionsFor(me, ALL_PROFILES).filter((s) => s.likesYouBack).map((s) => s.profile.id);

describe("tilldelning av mentorer", () => {
  const cohort = buildCohort(me, myMatches);
  const result = assignMentors(cohort, MENTORS);

  it("gruppen är 10 adepter och alla 10 får varsin mentor", () => {
    expect(cohort).toHaveLength(10);
    expect(result.assignedCount).toBe(10);
  });

  it("alla kontroller går igenom", () => {
    for (const c of result.checks) expect(c.passed, `${c.label}: ${c.detail}`).toBe(true);
  });

  it("ingen mentor överbokas och varje par är ömsesidigt", () => {
    for (const m of MENTORS) expect(result.load[m.id] ?? 0).toBeLessThanOrEqual(mentorCapacity(m));
    for (const a of result.assignments) {
      const ranking = cohort.find((c) => c.profile.id === a.menteeId)?.ranking ?? [];
      if (a.mentorId) expect(ranking).toContain(a.mentorId);
    }
  });

  it("när två vill ha samma mentor med en plats får en av dem nästa val, med förklaring", () => {
    const contested = cohort.flatMap((c) => c.ranking.slice(0, 1));
    const dup = contested.find((id, i) => contested.indexOf(id) !== i && mentorCapacity(MENTORS.find((m) => m.id === id)!) === 1);
    expect(dup, "testdatan ska ha en krock om förstahandsval").toBeDefined();
    const losers = result.assignments.filter((a) => a.rank !== null && a.rank > 1);
    expect(losers.length).toBeGreaterThan(0);
    for (const l of losers) expect(l.explanation.join(" ")).toMatch(/plats/);
  });

  it("om en mentor lämnar återbud fördelas adepten om", () => {
    const top = result.assignments.find((a) => a.menteeId === "me")?.mentorId;
    const without = MENTORS.filter((m) => m.id !== top);
    const after = assignMentors(buildCohort(me, myMatches, without), without);
    const mine = after.assignments.find((a) => a.menteeId === "me");
    expect(mine?.mentorId).not.toBe(top);
    expect(after.checks.every((c) => c.passed)).toBe(true);
  });

  it("utan ömsesidiga matchningar blir man utan, med förklaring", () => {
    const r = assignMentors(buildCohort(me, []), MENTORS);
    const mine = r.assignments.find((a) => a.menteeId === "me");
    expect(mine?.mentorId).toBeNull();
    expect(mine?.explanation[0]).toMatch(/Inga ömsesidiga/);
  });
});
