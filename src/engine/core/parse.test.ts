import { test } from "vitest";
import assert from "node:assert/strict";
import { ALL_DAYS, EMPLOYEES, INITIATIVES, SEED, WEEKDAYS, allocate, parseOfferSessions, parseWindows } from "./index.ts";
import type { Dataset } from "./index.ts";

test("tolkar initiativens tider som i Excel", () => {
  assert.deepEqual(parseWindows("Vardagar efter 15 och lördagar"), [
    { days: WEEKDAYS, start: 15, end: 21, modes: ["onsite", "digital"] },
    { days: ["sat"], start: 8, end: 20, modes: ["onsite", "digital"] },
  ]);
  assert.deepEqual(parseWindows("Onsdagar och torsdagar efter 16, lördagar"), [
    { days: ["wed"], start: 16, end: 21, modes: ["onsite", "digital"] },
    { days: ["thu"], start: 16, end: 21, modes: ["onsite", "digital"] },
    { days: ["sat"], start: 8, end: 20, modes: ["onsite", "digital"] },
  ]);
  assert.deepEqual(parseWindows("Vardagar 09–18, och kvällar digitalt"), [
    { days: WEEKDAYS, start: 9, end: 18, modes: ["onsite", "digital"] },
    { days: ALL_DAYS, start: 18, end: 22, modes: ["digital"] },
  ]);
  assert.deepEqual(parseWindows("Kvällar efter 18 och digitalt"), [
    { days: ALL_DAYS, start: 18, end: 22, modes: ["onsite", "digital"] },
  ]);
});

test("tolkar erbjudanden till pass", () => {
  const m1 = parseOfferSessions("M1", "Tisdagar 16–17, fyra tillfällen", 4, ["onsite"]);
  assert.equal(m1.length, 4);
  assert.ok(m1.every((s) => !s.flexible && s.hours === 1 && s.days[0] === "tue"));
  const m4 = parseOfferSessions("M4", "Måndagar 10–12, två tillfällen", 4, ["onsite"]);
  assert.deepEqual(m4.map((s) => s.hours), [2, 2]);
  const m8 = parseOfferSessions("M8", "Digitalt, valfri tid", 4, ["digital"]);
  assert.ok(m8.length === 4 && m8.every((s) => s.flexible));
});

test("fri text ger samma fördelning som den strukturerade testdatan", () => {
  const parsed: Dataset = {
    ...SEED,
    employees: EMPLOYEES.map((e) => ({
      ...e,
      sessions: parseOfferSessions(e.id, e.whenText, e.hours, [...new Set(e.sessions.flatMap((s) => s.modes))]),
    })),
    initiatives: INITIATIVES.map((i) => ({ ...i, windows: parseWindows(i.availabilityText) })),
  };
  const a = allocate(SEED);
  const b = allocate(parsed);
  assert.deepEqual(
    b.bookings.map((x) => [x.id, x.hours]),
    a.bookings.map((x) => [x.id, x.hours]),
  );
});
