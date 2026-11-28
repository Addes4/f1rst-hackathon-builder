import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { AllocationResult, Change } from "@/engine";
import { useKontaktbanken } from "@/lib/kontaktbanken-store";

export const Route = createFileRoute("/aterbud")({
  head: () => ({
    meta: [
      { title: "Återbud – Kontaktbanken" },
      {
        name: "description",
        content: "Lämna återbud för mars och se vad som ändras för medarbetare och initiativ.",
      },
      { property: "og:title", content: "Återbud – Kontaktbanken" },
      {
        property: "og:description",
        content: "Lämna återbud för mars och se vad som ändras för medarbetare och initiativ.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CancellationPage,
});

interface DiffSnapshot {
  employeeId: string;
  employeeLabel: string;
  before: AllocationResult;
  after: AllocationResult;
  changes: Change[];
  affected: string[];
}

function hoursForEmployee(result: AllocationResult, employeeId: string) {
  return result.bookings
    .filter((b) => b.employeeId === employeeId)
    .reduce((sum, b) => sum + b.hours, 0);
}

function hoursForInitiative(result: AllocationResult, initiativeId: string) {
  return result.bookings
    .filter((b) => b.initiativeId === initiativeId)
    .reduce((sum, b) => sum + b.hours, 0);
}

function CancellationPage() {
  const {
    employees,
    initiatives,
    cancelledEmployeeIds,
    cancelEmployeeForMarch,
    restoreEmployeeForMarch,
  } = useKontaktbanken();

  const [selectedId, setSelectedId] = useState(employees[0]?.id ?? "");
  const [diff, setDiff] = useState<DiffSnapshot | null>(null);

  const selectedEmployee = employees.find((e) => e.id === selectedId);
  const isAlreadyCancelled = cancelledEmployeeIds.includes(selectedId);

  const handleCancel = () => {
    if (!selectedEmployee) return;
    const { before, after, changes, affected } = cancelEmployeeForMarch(selectedEmployee.id);
    setDiff({
      employeeId: selectedEmployee.id,
      employeeLabel: `${selectedEmployee.id} · ${selectedEmployee.companyAndRole}`,
      before,
      after,
      changes,
      affected,
    });
  };

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">Återbud för mars</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Välj en medarbetare som behöver lämna återbud och se direkt vad som ändras i fördelningen.
        </p>
      </section>

      <section className="card-lilac rounded-2xl p-6 space-y-5">
        <div className="space-y-2">
          <label htmlFor="aterbud-medarbetare" className="block text-base font-bold text-foreground">
            Välj medarbetare
          </label>
          <select
            id="aterbud-medarbetare"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full max-w-xl rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.id} · {emp.companyAndRole} ({emp.hours} h)
                {cancelledEmployeeIds.includes(emp.id) ? " – återbud lämnat" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleCancel}
            disabled={!selectedEmployee || isAlreadyCancelled}
            className="rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            Lämna återbud för mars
          </button>
          {isAlreadyCancelled && selectedEmployee && (
            <button
              type="button"
              onClick={() => restoreEmployeeForMarch(selectedEmployee.id)}
              className="rounded-xl border border-border bg-card px-5 py-3 text-base font-bold text-foreground hover:bg-secondary"
            >
              Ångra återbud
            </button>
          )}
        </div>
      </section>

      {diff && (
        <section aria-live="polite" aria-labelledby="vad-har-andrats" className="space-y-5">
          <h2 id="vad-har-andrats" className="text-2xl font-bold text-foreground">
            Vad har ändrats
          </h2>
          <div className="card-yellow rounded-2xl p-5 space-y-2">
            <p className="text-base font-bold text-foreground">
              Återbud registrerat för {diff.employeeLabel}
            </p>
            <p className="text-base text-foreground">
              Erbjudna timmar totalt: <strong>{diff.before.summary.offeredHours} h</strong> före →{" "}
              <strong>{diff.after.summary.offeredHours} h</strong> efter. Bokade timmar:{" "}
              <strong>{diff.before.summary.bookedHours} h</strong> före →{" "}
              <strong>{diff.after.summary.bookedHours} h</strong> efter.
            </p>
          </div>

          {diff.affected.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xl font-bold text-foreground">
                Meddelanden till alla berörda ({diff.affected.length})
              </h3>
              <p className="text-base text-muted-foreground">
                Redan bekräftade bokningar flyttas inte. Bara lediga timmar fördelas om.
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                {diff.affected.map((partyId) => {
                  const emp = employees.find((e) => e.id === partyId);
                  const init = initiatives.find((i) => i.id === partyId);
                  const title = emp
                    ? `${emp.id} · ${emp.companyAndRole}`
                    : init
                      ? `${init.id} · ${init.name}`
                      : partyId;
                  return (
                    <article key={partyId} className="card-mint rounded-2xl p-5 space-y-2">
                      <h4 className="text-base font-bold text-foreground">{title}</h4>
                      <ul className="space-y-1.5">
                        {diff.changes
                          .filter((c) => c.partyId === partyId)
                          .map((c) => (
                            <li
                              key={c.text}
                              className={`text-sm text-foreground ${c.kind === "summary" ? "font-bold" : ""}`}
                            >
                              {c.kind === "removed" ? "− " : c.kind === "added" ? "+ " : ""}
                              {c.text}
                            </li>
                          ))}
                      </ul>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h3 className="text-lg font-bold text-foreground">Berörda medarbetare</h3>
              <ul className="space-y-2">
                {employees
                  .filter(
                    (emp) =>
                      emp.id === diff.employeeId ||
                      hoursForEmployee(diff.before, emp.id) !== hoursForEmployee(diff.after, emp.id),
                  )
                  .map((emp) => (
                    <li key={emp.id} className="rounded-xl bg-muted p-3 text-base text-foreground">
                      <p className="font-bold">
                        {emp.id} · {emp.companyAndRole}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Före: {hoursForEmployee(diff.before, emp.id)} h bokat ({emp.hours} h
                        erbjudet) → Efter: {hoursForEmployee(diff.after, emp.id)} h bokat (
                        {emp.id === diff.employeeId ? 0 : emp.hours} h erbjudet)
                      </p>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
              <h3 className="text-lg font-bold text-foreground">Berörda initiativ</h3>
              {(() => {
                const affected = initiatives.filter(
                  (init) =>
                    hoursForInitiative(diff.before, init.id) !==
                    hoursForInitiative(diff.after, init.id),
                );
                if (affected.length === 0) {
                  return (
                    <p className="text-base text-muted-foreground">
                      Inga initiativs bokade timmar ändrades i den aktuella fördelningen.
                    </p>
                  );
                }
                return (
                  <ul className="space-y-2">
                    {affected.map((init) => (
                      <li key={init.id} className="rounded-xl bg-muted p-3 text-base text-foreground">
                        <p className="font-bold">
                          {init.id} · {init.name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Före: {hoursForInitiative(diff.before, init.id)} h → Efter:{" "}
                          {hoursForInitiative(diff.after, init.id)} h (av {init.requestedHours} h
                          önskat)
                        </p>
                      </li>
                    ))}
                  </ul>
                );
              })()}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}