import { describe, expect, it } from "vitest";
import { SEED } from "@/engine/core";
import { DEMO_ADEPTS, DEMO_MENTORS } from "./demo";
import { canAttend, SEED_EVENTS, seatsLeft } from "./events";

const ev = (id: string) => SEED_EVENTS.find((e) => e.id === id)!;
const A = (id: string) => DEMO_ADEPTS.find((p) => p.id === id)!;

describe("evenemang", () => {
  it("HHS-evenemang: HHS-student får anmäla sig, KTH-student får inte", () => {
    expect(canAttend(ev("e01"), { kind: "person", person: A("A2") }).ok).toBe(true);
    const kth = canAttend(ev("e01"), { kind: "person", person: A("A1") });
    expect(kth.ok).toBe(false);
    expect(kth.reason).toContain("HHS");
  });

  it("under 18 anmäler aldrig sig själv, initiativet anmäler gruppen", () => {
    expect(canAttend(ev("e02"), { kind: "person", person: A("A8") }).ok).toBe(false);
    const i4 = SEED.initiatives.find((i) => i.id === "I4")!;
    expect(canAttend(ev("e02"), { kind: "initiative", initiative: i4 }).ok).toBe(true);
  });

  it("åldersgräns och roll följs", () => {
    const i1 = SEED.initiatives.find((i) => i.id === "I1")!;
    expect(canAttend(ev("e05"), { kind: "initiative", initiative: i1 }).ok).toBe(false);
    expect(canAttend(ev("e08"), { kind: "person", person: A("A1") }).ok).toBe(false);
    expect(canAttend(ev("e08"), { kind: "person", person: DEMO_MENTORS[0]! }).ok).toBe(true);
  });

  it("platser räknas med anmälda grupper, fullt ger reservlista", () => {
    expect(seatsLeft(ev("e01"), [])).toBe(8);
    expect(seatsLeft(ev("e01"), [{ by: "I1", participants: 6, status: "anmäld" }])).toBe(2);
    expect(seatsLeft(ev("e03"), [])).toBe(0);
  });
});
