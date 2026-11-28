import { createFileRoute } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import * as core from "@/engine/core";
import { Panel, PageHeader, PassFail } from "@/components/bridge/ui";
import { useBridge } from "@/lib/bridge/store";

export const Route = createFileRoute("/admin/testcenter")({
  head: () => ({ meta: [{ title: "Testcenter – Meant2B" }] }),
  component: Testcenter,
});

function Testcenter() {
  const b = useBridge();
  const { data, result, locked, modified } = b.official;
  const cancelled = b.overrides.cancellations.length > 0;
  const original = !modified && !cancelled;
  const official = core.officialTests(data, result);
  const generic = core.runChecks(data, result, { locked });
  const negative = core.negativeTests(data, result);
  const passedOfficial = official.filter((t) => t.passed).length;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Programansvarig" title="Testcenter">
        Testerna körs mot den aktuella fördelningens faktiska bokningar varje gång sidan visas. Inga resultat är hårdkodade.
      </PageHeader>

      <Panel
        title={`Officiella acceptanstester · ${original ? `${passedOfficial} av ${official.length} godkända` : "gäller originaldatan"}`}
      >
        {!original && (
          <p className="mb-4 rounded-lg border border-border bg-muted px-4 py-3 text-sm">
            Förutsättningarna är ändrade{cancelled ? " (återbud)" : ""}. De sju officiella testerna gäller originaldatan, därför testas de generella
            reglerna nedan mot den nya datan. Återställ officiell testdata för att köra dem igen.
          </p>
        )}
        <ol className="divide-y divide-border">
          {official.map((t) => (
            <li key={t.id} className={`py-3.5 ${original ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  <span className="mr-2 tabular-nums text-muted-foreground">{t.id.replace("T", "Test ")}</span>
                  {t.title}
                </p>
                {original ? <PassFail passed={t.passed} /> : <span className="text-xs text-muted-foreground">Ej tillämpligt</span>}
              </div>
              <ul className="mt-1.5 space-y-0.5 text-sm text-muted-foreground">
                {t.details.filter(Boolean).map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={`Generella regler · ${generic.filter((c) => c.passed).length} av ${generic.length} godkända`}>
          <ul className="divide-y divide-border">
            {generic.map((c) => (
              <li key={c.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{c.label}</p>
                  <PassFail passed={c.passed} />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{c.rule} · {c.details[0]}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Negativa tester: otillåtna bokningar">
          <ul className="divide-y divide-border">
            {negative.map((n) => (
              <li key={n.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <ShieldAlert size={15} aria-hidden className="text-muted-foreground" />
                    {n.title}
                  </p>
                  <PassFail passed={n.blocked} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Försök: {n.proposal.employeeId} → {n.proposal.initiativeId}, {n.proposal.participants} deltagare, {n.proposal.format}
                  {n.proposal.participantAge ? `, ${n.proposal.participantAge} år` : ""}. {n.blocked ? "Blockerad:" : "Släpptes igenom:"}
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
                  {n.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {n.alternative && <p className="mt-1 text-xs font-medium text-[var(--status-pass)]">Säkert alternativ: {n.alternative}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
