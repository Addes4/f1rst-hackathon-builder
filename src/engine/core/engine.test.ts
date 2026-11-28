// Tester mot facit i Testdata_utmaning_4_Natverket.xlsx. Kör: npm test
import { test } from "vitest";
import assert from "node:assert/strict";
import { SEED, allocate, cancelEmployee, runChecks } from "./index.ts";
import type { Dataset } from "./index.ts";

const r = allocate(SEED);
const hoursTo = (emp: string, ini: string) =>
  r.bookings.filter((b) => b.employeeId === emp && b.initiativeId === ini).reduce((a, b) => a + b.hours, 0);
const got = (ini: string) => r.initiatives.find((i) => i.initiativeId === ini)?.got ?? 0;

test("29 erbjudna timmar, 33 önskade", () => {
  assert.equal(r.totals.offered, 29);
  assert.equal(r.totals.wanted, 33);
});

test("bokar så många timmar som går (25 av 27 användbara)", () => {
  assert.equal(r.totals.booked, 25);
  assert.equal(r.totals.noMatch, 2);
});

test("facit: ingen medarbetare över sina erbjudna timmar", () => {
  for (const e of SEED.employees) {
    const booked = r.bookings.filter((b) => b.employeeId === e.id).reduce((a, b) => a + b.hours, 0);
    assert.ok(booked <= e.hours, `${e.id} överbokad`);
  }
});

test("facit: M2, M4, M5 och M7 bokas bara av I5", () => {
  for (const b of r.bookings) {
    if (["M2", "M4", "M5", "M7"].includes(b.employeeId)) assert.equal(b.initiativeId, "I5", b.id);
  }
});

test("facit: M9 passar inget initiativ och verktyget säger det", () => {
  assert.equal(r.bookings.filter((b) => b.employeeId === "M9").length, 0);
  const m9 = r.employees.find((e) => e.employeeId === "M9");
  assert.equal(m9?.status, "nomatch");
  assert.ok(m9?.explanation.some((x) => x.includes("I3")), "förklaringen ska nämna I3");
});

test("facit: I1 får minst en timme, bara studiebesök av M10", () => {
  assert.ok(got("I1") >= 1);
  for (const b of r.bookings.filter((x) => x.initiativeId === "I1")) {
    assert.equal(b.employeeId, "M10");
    assert.equal(b.category, "studiebesok");
  }
});

test("regel 3: M10 går till I1 (ingen tid i februari) före I4", () => {
  assert.equal(hoursTo("M10", "I1"), 3);
  assert.equal(hoursTo("M10", "I4"), 0);
});

test("facit: M2:s grupp (max 6) varnar för I5:s åtta unga", () => {
  const m2 = r.bookings.find((b) => b.id === "M2-I5");
  assert.ok(m2 && m2.warnings.length === 1);
});

test("facit: mentorskap med M6 för I3 kräver grupp med ledare för 17-åringar", () => {
  const m6 = r.bookings.find((b) => b.id === "M6-I3");
  assert.ok(m6);
  assert.ok(m6.safetyNotes.some((n) => n.includes("säkerhetsregel 5")));
});

test("facit: I1–I4 har unga under 18 – aldrig på tu man hand, digitalt bara med initiativet", () => {
  for (const b of r.bookings.filter((x) => ["I1", "I2", "I3", "I4"].includes(x.initiativeId))) {
    assert.ok(b.safetyNotes.some((n) => n.includes("säkerhetsregel 1")), b.id);
    if (b.modes.includes("digital")) assert.ok(b.safetyNotes.some((n) => n.includes("närvarande")), b.id);
  }
});

test("alla kontroller går igenom", () => {
  for (const c of runChecks(SEED, r)) assert.ok(c.passed, `${c.label}: ${c.details.join(" ")}`);
});

test("återbud M4: I5 fördelas om till ledig tid, inga andra bokningar flyttas", () => {
  const o = cancelEmployee(SEED, r, "M4");
  assert.equal(o.after.bookings.filter((b) => b.employeeId === "M4").length, 0);
  for (const b of r.bookings.filter((x) => x.employeeId !== "M4")) {
    const a = o.after.bookings.find((x) => x.id === b.id);
    assert.ok(a && a.hours >= b.hours, `${b.id} får inte minska`);
  }
  const newForI5 = o.after.bookings.filter(
    (b) => b.initiativeId === "I5" && ["M2", "M5", "M7"].includes(b.employeeId) && !r.bookings.some((x) => x.id === b.id),
  );
  assert.ok(newForI5.length > 0, "I5 ska få ny tid från M2, M5 eller M7");
  assert.ok(o.affected.includes("I5") && o.affected.includes("M4"));
  for (const c of runChecks(o.data, o.after, { locked: o.locked })) assert.ok(c.passed, `${c.label}: ${c.details.join(" ")}`);
});

test("säkerhetsregel 2: en ung under 18 kan inte boka själv", () => {
  const data: Dataset = {
    ...SEED,
    initiatives: [
      ...SEED.initiatives,
      {
        id: "U1", kind: "individual", name: "Ung person", ageMin: 16, ageMax: 16, youthCount: 1,
        needs: ["cv"], needsText: "Cv", availabilityText: "Digitalt", hoursWanted: 1, gotTimeLastMonth: false,
        windows: [{ days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"], start: 8, end: 21, modes: ["digital"] }],
      },
    ],
  };
  const res = allocate(data);
  assert.equal(res.bookings.filter((b) => b.initiativeId === "U1").length, 0);
});
