import { createFileRoute } from "@tanstack/react-router";
import { useKontaktbanken } from "@/lib/kontaktbanken-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fördelning – Kontaktbanken" },
      {
        name: "description",
        content: "Översikt över erbjudna, önskade, bokade och ofördelade timmar i Kontaktbanken.",
      },
      { property: "og:title", content: "Fördelning – Kontaktbanken" },
      {
        property: "og:description",
        content: "Översikt över erbjudna, önskade, bokade och ofördelade timmar i Kontaktbanken.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AllocationPage,
});

const PASTEL_CYCLE = ["card-mint", "card-yellow", "card-blue", "card-lilac"] as const;

function AllocationPage() {
  const { employees, initiatives, cancelledEmployeeIds, allocation, lastRunAt, runAllocation } =
    useKontaktbanken();

  const cancelledSet = new Set(cancelledEmployeeIds);

  const kpis = [
    { label: "Erbjudna timmar", value: `${allocation.summary.offeredHours} h`, tone: "card-mint" },
    { label: "Önskade timmar", value: `${allocation.summary.requestedHours} h`, tone: "card-yellow" },
    { label: "Bokade timmar", value: `${allocation.summary.bookedHours} h`, tone: "card-blue" },
    { label: "Önskade timmar som saknas", value: `${allocation.summary.unmatchedHours} h`, tone: "card-lilac" },
  ];

  return (
    <div className="space-y-10">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">Fördelning för mars</h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Tid från medarbetare matchas mot ungas och initiativs behov efter tydliga regler.
          </p>
        </div>
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <button
            type="button"
            onClick={runAllocation}
            className="rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90"
          >
            Kör fördelning
          </button>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {lastRunAt
              ? `Senast körd kl. ${lastRunAt}. Samma data ger alltid samma fördelning.`
              : "Fördelningen följer säkerhets- och fördelningsreglerna under Regler."}
          </p>
        </div>
      </section>

      <section aria-label="Nyckeltal" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={`${kpi.tone} rounded-2xl p-5`}>
            <p className="text-sm font-bold text-foreground">{kpi.label}</p>
            <p className="mt-2 text-3xl font-bold text-foreground">{kpi.value}</p>
          </div>
        ))}
        <p className="col-span-2 text-base text-muted-foreground lg:col-span-4">
          Av den erbjudna tiden passar <strong>{allocation.summary.noMatchHours} h</strong> inget
          initiativ (fel tid eller innehåll), och <strong>{allocation.summary.reserveHours} h</strong>{" "}
          ligger i reserv och används automatiskt vid återbud.
        </p>
      </section>

      <section aria-labelledby="initiativ-rubrik" className="space-y-4">
        <h2 id="initiativ-rubrik" className="text-2xl font-bold text-foreground">
          Per initiativ
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {initiatives.map((init, idx) => {
            const initBookings = allocation.bookings.filter((b) => b.initiativeId === init.id);
            const receivedHours = initBookings.reduce((sum, b) => sum + b.hours, 0);
            const percent =
              init.requestedHours > 0
                ? Math.min(100, Math.round((receivedHours / init.requestedHours) * 100))
                : 0;
            const tone = PASTEL_CYCLE[idx % PASTEL_CYCLE.length];

            return (
              <article key={init.id} className={`${tone} rounded-2xl p-6 space-y-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-foreground">
                      {init.id} · {init.name}
                    </h3>
                    <p className="mt-1 text-base text-foreground/85">
                      {init.ageRange}, {init.youthCount} unga · {init.needsDescription}
                    </p>
                    <p className="text-sm text-foreground/80">Kan träffas: {init.availability}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-card px-3 py-1 text-sm font-bold text-foreground border border-border">
                    {receivedHours} / {init.requestedHours} h
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div
                    role="progressbar"
                    aria-label={`Tilldelad tid för ${init.name}`}
                    aria-valuenow={receivedHours}
                    aria-valuemin={0}
                    aria-valuemax={init.requestedHours}
                    className="h-3 w-full overflow-hidden rounded-full bg-card border border-border"
                  >
                    <div className="h-full bg-primary transition-all" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="text-sm text-foreground/85">
                    Fick tid i februari: <strong>{init.receivedTimeLastMonth ? "Ja" : "Nej"}</strong>
                  </p>
                </div>

                {initBookings.length > 0 ? (
                  <ul className="space-y-2.5">
                    {initBookings.map((booking) => (
                      <li
                        key={booking.id}
                        className="rounded-xl bg-card p-3.5 border border-border space-y-2"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-bold text-foreground">{booking.employeeLabel}</span>
                          <span className="text-sm font-bold text-foreground">{booking.hours} h</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {booking.meetingType} · {booking.dayAndTime} · {booking.format}
                        </p>
                        {booking.warnings.map((w) => (
                          <p
                            key={w}
                            className="rounded-md border border-border bg-[var(--status-fail-bg)] px-2.5 py-1.5 text-sm font-bold text-foreground"
                          >
                            ⚠ {w}
                          </p>
                        ))}
                        {booking.safetyNotes.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {booking.safetyNotes.map((note) => (
                              <span
                                key={note}
                                className="rounded-md bg-secondary px-2.5 py-0.5 text-xs font-bold text-secondary-foreground"
                              >
                                {note}
                              </span>
                            ))}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl bg-card/80 p-3.5 text-sm text-foreground/85 border border-border">
                    Inga bokningar ännu.
                  </p>
                )}

                {receivedHours < init.requestedHours &&
                  (allocation.initiativeNotes[init.id]?.length ?? 0) > 0 && (
                    <div className="rounded-xl bg-card/80 p-3.5 border border-border space-y-1.5">
                      <p className="text-sm font-bold text-foreground">
                        Varför inte {init.requestedHours - receivedHours} h till?
                      </p>
                      <ul className="list-disc space-y-1 pl-5 text-sm text-foreground/90">
                        {allocation.initiativeNotes[init.id]?.map((note) => <li key={note}>{note}</li>)}
                      </ul>
                    </div>
                  )}
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="medarbetare-rubrik" className="space-y-4">
        <h2 id="medarbetare-rubrik" className="text-2xl font-bold text-foreground">
          Per medarbetare
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {employees.map((emp) => {
            const isCancelled = cancelledSet.has(emp.id);
            const bookedHours = allocation.bookings
              .filter((b) => b.employeeId === emp.id)
              .reduce((sum, b) => sum + b.hours, 0);
            const offered = isCancelled ? 0 : emp.hours;

            return (
              <article
                key={emp.id}
                className="rounded-2xl bg-card p-5 border border-border space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-foreground">
                    {emp.id} · {emp.companyAndRole}
                  </h3>
                  <span className="shrink-0 rounded-lg bg-secondary px-2.5 py-1 text-sm font-bold text-secondary-foreground">
                    {bookedHours} / {offered} h
                  </span>
                </div>
                <p className="text-sm text-foreground">{emp.offersDescription}</p>
                <p className="text-sm text-muted-foreground">{emp.availability}</p>
                {isCancelled && (
                  <p className="text-sm font-bold text-destructive">Återbud lämnat för mars</p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="ofordelat-rubrik" className="space-y-4">
        <h2 id="ofordelat-rubrik" className="text-2xl font-bold text-foreground">
          Ej fördelat – och varför
        </h2>
        {allocation.unallocated.length > 0 ? (
          <ul className="space-y-3">
            {allocation.unallocated.map((item) => (
              <li key={item.id} className="card-yellow rounded-2xl p-5 space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-bold text-foreground">{item.targetName}</h3>
                  <span className="rounded-lg bg-card px-3 py-1 text-sm font-bold text-foreground border border-border">
                    {item.status === "saknas"
                      ? `Saknar ${item.hours} h`
                      : item.status === "reserv"
                        ? `${item.hours} h i reserv`
                        : `${item.hours} h utan match`}
                  </span>
                </div>
                <p className="text-base text-foreground">
                  <strong>Varför:</strong> {item.reason}
                </p>
                <p className="text-base text-foreground">
                  <strong>Förslag:</strong> {item.suggestion}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="card-yellow rounded-2xl p-6">
            <p className="text-base text-foreground">
              Ingen fördelning har beräknats ännu. När fördelningsmotorn i{" "}
              <code className="font-bold">src/engine/index.ts</code> är inkopplad visas ofördelade
              timmar här med förklaring och förslag.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
