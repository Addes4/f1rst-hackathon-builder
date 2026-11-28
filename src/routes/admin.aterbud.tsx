import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Undo2 } from "lucide-react";
import * as core from "@/engine/core";
import { Badge, Panel, PageHeader, Stat, btn, input } from "@/components/bridge/ui";
import { useBridge } from "@/lib/bridge/store";

export const Route = createFileRoute("/admin/aterbud")({
  head: () => ({ meta: [{ title: "Återbud – Meant2B" }] }),
  component: Cancellation,
});

function Cancellation() {
  const b = useBridge();
  const [choice, setChoice] = useState("M4");
  const outcome = b.official.outcomes.at(-1);
  const active = b.official.data.employees.filter((e) => !e.cancelled);

  const simulate = () => {
    if (b.overrides.cancellations.includes(choice)) return;
    const preview = core.cancelEmployee(b.official.data, b.official.result, choice);
    b.update((s) => ({ ...s, overrides: { ...s.overrides, cancellations: [...s.overrides.cancellations, choice] } }));
    for (const c of preview.changes) b.notify(c.partyId, c.text);
  };

  const lost = outcome ? outcome.before.totals.offered - outcome.after.totals.offered : 0;
  const removed = outcome?.changes.filter((c) => c.kind === "removed" && c.partyType === "initiative") ?? [];
  const added = outcome?.changes.filter((c) => c.kind === "added" && c.partyType === "initiative") ?? [];
  const remaining = outcome?.after.initiatives.filter((i) => i.got < i.wanted) ?? [];

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Programansvarig · bonus" title="Automatisk omfördelning vid återbud">
        Välj en medarbetare som lämnar återbud för hela mars. Bokningarna tas bort, lediga timmar fördelas om med samma regler och opåverkade bokningar
        ligger kvar. Ersättning lovas bara om det finns en giltig ledig tid.
      </PageHeader>

      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <label className="space-y-1.5">
            <span className="block text-sm font-medium">Medarbetare</span>
            <select className={`${input} w-72`} value={choice} onChange={(e) => setChoice(e.target.value)}>
              {active.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.id} · {e.role}, {e.company.toLowerCase()} ({e.hours} h)
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={btn.primary} onClick={simulate} disabled={!active.some((e) => e.id === choice)}>
            Simulera återbud
          </button>
          {b.overrides.cancellations.length > 0 && (
            <button type="button" className={btn.secondary} onClick={() => b.update((s) => ({ ...s, overrides: { ...s.overrides, cancellations: [] } }))}>
              <Undo2 size={16} aria-hidden /> Ångra alla återbud
            </button>
          )}
        </div>
        {b.overrides.cancellations.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Återbud: {b.overrides.cancellations.join(", ")}</p>}
      </Panel>

      {outcome ? (
        <>
          <section className="grid grid-cols-2 gap-6 rounded-xl border border-border bg-card p-6 lg:grid-cols-4">
            <Stat label="Kapacitet" value={<span className="flex items-center gap-2">{outcome.before.totals.offered}<ArrowRight size={18} aria-hidden />{outcome.after.totals.offered} h</span>} />
            <Stat label="Förlorad kapacitet" value={`${lost} h`} />
            <Stat label="Bokat" value={<span className="flex items-center gap-2">{outcome.before.totals.booked}<ArrowRight size={18} aria-hidden />{outcome.after.totals.booked} h</span>} />
            <Stat label="Berörda parter" value={outcome.affected.length} hint={outcome.affected.join(", ")} />
          </section>
          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Påverkade bokningar">
              <ul className="space-y-2 text-sm">
                {removed.length ? removed.map((c) => <li key={c.text}><Badge tone="fail">{c.partyId}</Badge> {c.text}</li>) : <li className="text-muted-foreground">Inga bokningar påverkades.</li>}
              </ul>
            </Panel>
            <Panel title="Nya alternativa bokningar">
              <ul className="space-y-2 text-sm">
                {added.length ? added.map((c) => <li key={c.text}><Badge tone="green">{c.partyId}</Badge> {c.text}</li>) : <li className="text-muted-foreground">Ingen giltig ledig tid fanns. Ingen ersättning lovas.</li>}
              </ul>
            </Panel>
            <Panel title="Återstående behov">
              <ul className="space-y-2 text-sm">
                {remaining.map((i) => (
                  <li key={i.initiativeId}>
                    <span className="font-semibold">{i.initiativeId}</span> saknar {i.wanted - i.got} h
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
          <Panel title="Notiser till berörda">
            <ul className="grid gap-2 text-sm sm:grid-cols-2">
              {outcome.changes.map((c) => (
                <li key={`${c.partyId}-${c.text}`} className="rounded-lg border border-border px-3 py-2">
                  <span className="font-semibold">{c.partyId}:</span> {c.text}
                </li>
              ))}
            </ul>
          </Panel>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Inget återbud simulerat ännu. Det officiella testet är M4.</p>
      )}
    </div>
  );
}
