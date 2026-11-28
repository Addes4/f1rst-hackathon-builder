import { test } from "vitest";
import assert from "node:assert/strict";
import { SEED, allocate, cancelEmployee, negativeTests, officialTests, schedule } from "./index.ts";

const r = allocate(SEED);

test("alla sju officiella acceptanstester går igenom på originaldatan", () => {
  for (const t of officialTests(SEED, r)) assert.ok(t.passed, `${t.id} ${t.title}: ${t.details.join(" | ")}`);
});

test("alla negativa tester blockeras", () => {
  for (const n of negativeTests(SEED, r)) assert.ok(n.blocked, `${n.id} ${n.title} borde blockeras`);
});

test("schemat har en post per bokad timme och fasta pass på rätt veckodag", () => {
  const s = schedule(SEED, r);
  assert.equal(s.reduce((a, e) => a + (e.end - e.start), 0), r.totals.booked);
  assert.ok(s.filter((e) => e.employeeId === "M1").every((e) => e.day === "tue" && e.start === 16));
});

test("återbud M4: kapacitet 29 → 25", () => {
  const o = cancelEmployee(SEED, r, "M4");
  assert.equal(o.before.totals.offered, 29);
  assert.equal(o.after.totals.offered, 25);
});
