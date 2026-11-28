import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Play, RotateCcw } from "lucide-react";
import * as core from "@/engine/core";
import { Badge, Panel, PageHeader, Stat, btn } from "@/components/bridge/ui";
import { useBridge } from "@/lib/bridge/store";
import { EMPTY_OVERRIDES } from "@/lib/bridge/official";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Programansvarig – Meant2B" }] }),
  component: AdminOverview,
});

const DAYS: core.Day[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function AdminOverview() {
  const b = useBridge();
  const { data, result } = b.official;
  const [week, setWeek] = useState(1);
  const [ranAt, setRanAt] = useState<string | null>(null);
  const t = result.totals;
  const helped = result.initiatives.filter((i) => i.got > 0).length;
  const entries = core.schedule(data, result);
  const unmatchedAdepts = b.adepts.filter((a) => !b.group.pairs.has(a.id));

  const setHours = (id: string, v: number) => b.update((s) => ({ ...s, overrides: { ...s.overrides, employeeHours: { ...s.overrides.employeeHours, [id]: v } } }));
  const setWanted = (id: string, v: number) => b.update((s) => ({ ...s, overrides: { ...s.overrides, initiativeWanted: { ...s.overrides.initiativeWanted, [id]: v } } }));
  const setFeb = (id: string, v: boolean) => b.update((s) => ({ ...s, overrides: { ...s.overrides, initiativeFeb: { ...s.overrides.initiativeFeb, [id]: v } } }));

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Programansvarig · mars, relativa veckor 1–4"
        title="Fördelning av företagens tid"
        actions={
          <>
            <button type="button" className={btn.primary} onClick={() => setRanAt(new Date().toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", second: "2-digit" }))}>
              <Play size={16} aria-hidden /> Kör om fördelningen
            </button>
            <button type="button" className={btn.secondary} onClick={() => b.set("overrides", EMPTY_OVERRIDES)}>
              <RotateCcw size={16} aria-hidden /> Återställ officiell testdata
            </button>
          </>
        }
      >
        Officiell testdata från Testdata_utmaning_4_Natverket.xlsx. Fördelningen är ett min-cost-flow-problem: säkerhet, tid, innehåll och
        gruppstorlek är hårda krav, prioritering och minst en timme per initiativ är optimeringsmål. Excel anger inget år, så mars visas som
        vecka 1–4.
        {ranAt && <span className="mt-1 block font-medium text-foreground">Fördelningen kördes om kl. {ranAt}. Samma data ger alltid samma resultat.</span>}
        {b.official.modified && <span className="mt-1 block font-medium text-foreground">Förutsättningarna är ändrade. Testcenter testar nu de generella reglerna.</span>}
      </PageHeader>

      <section aria-label="Nyckeltal" className="grid grid-cols-2 gap-6 rounded-xl border border-border bg-card p-6 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Tillgänglig tid" value={`${t.offered} h`} />
        <Stat label="Efterfrågad tid" value={`${t.wanted} h`} />
        <Stat label="Bokad tid" value={`${t.booked} h`} />
        <Stat label="Outnyttjad tid" value={`${t.offered - t.booked} h`} hint={`${t.noMatch} h utan match · ${t.reserve} h reserv`} />
        <Stat label="Ej uppfyllt behov" value={`${t.unmet} h`} />
        <Stat label="Initiativ som fått hjälp" value={`${helped} av ${result.initiatives.length}`} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Medarbetarnas kapacitet" actions={<span className="text-xs text-muted-foreground">Ändra timmar för att testa</span>}>
          <div className="-m-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Medarbetare</th>
                  <th className="px-3 py-2.5 font-medium">Aktivitet och tid</th>
                  <th className="px-3 py-2.5 font-medium">Timmar</th>
                  <th className="px-3 py-2.5 font-medium">Bokat</th>
                  <th className="px-5 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.employees.map((e) => {
                  const s = result.employees.find((x) => x.employeeId === e.id);
                  return (
                    <tr key={e.id} className="border-b border-border align-top last:border-0">
                      <td className="px-5 py-2.5">
                        <p className="font-semibold">{e.id}</p>
                        <p className="text-xs text-muted-foreground">{e.role}, {e.company.toLowerCase()}</p>
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        {e.offerText}
                        <br />
                        <span className="text-muted-foreground">{e.whenText}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        {e.cancelled ? (
                          <Badge tone="fail">Återbud</Badge>
                        ) : (
                          <input
                            type="number"
                            min={0}
                            max={20}
                            aria-label={`Timmar för ${e.id}`}
                            className="w-16 rounded-md border border-input bg-card px-2 py-1 text-sm tabular-nums"
                            value={e.hours}
                            onChange={(ev) => setHours(e.id, Math.max(0, Number(ev.target.value)))}
                          />
                        )}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{s?.booked ?? 0} h</td>
                      <td className="px-5 py-2.5 text-xs">
                        {s?.status === "full" && <Badge tone="green">Fullbokad</Badge>}
                        {s?.status === "partial" && <Badge>Delvis</Badge>}
                        {s?.status === "reserve" && <Badge tone="lime">Reserv</Badge>}
                        {s?.status === "nomatch" && <Badge tone="warn">Ingen match</Badge>}
                        {s && s.free > 0 && s.status !== "cancelled" && <p className="mt-1 max-w-56 text-muted-foreground">{s.explanation[s.explanation.length - 1]}</p>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Fördelningsregler">
          <ol className="list-decimal space-y-1.5 pl-5 text-sm">
            {[
              "En medarbetare bokas aldrig fler timmar än hen erbjuder.",
              "Varje initiativ får minst en timme om det går.",
              "Initiativ som inte fick tid förra månaden prioriteras.",
              "Aktiviteten måste motsvara initiativets behov.",
              "Tiderna måste överlappa. Inga dubbelbokningar.",
              "Maximal gruppstorlek respekteras. Ett gruppmöte kostar bara medarbetarens tid.",
              "Initiativ får inte fler timmar än de efterfrågar.",
              "Så mycket tillåten tid som möjligt används. Inga påhittade tider.",
              "Vid återbud flyttas inga opåverkade bokningar.",
            ].map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
          <p className="mb-1.5 mt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Säkerhetsregler, under 18</p>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {core.SAFETY_RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Initiativens behov och tilldelade timmar">
        <div className="-m-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="px-5 py-2.5 font-medium">Initiativ</th>
                <th className="px-3 py-2.5 font-medium">Behov</th>
                <th className="px-3 py-2.5 font-medium">Önskar</th>
                <th className="px-3 py-2.5 font-medium">Tid i februari</th>
                <th className="px-3 py-2.5 font-medium">Tilldelat</th>
                <th className="px-5 py-2.5 font-medium">Varför inte mer</th>
              </tr>
            </thead>
            <tbody>
              {data.initiatives.map((i) => {
                const s = result.initiatives.find((x) => x.initiativeId === i.id);
                return (
                  <tr key={i.id} className="border-b border-border align-top last:border-0">
                    <td className="px-5 py-2.5">
                      <p className="font-semibold">{i.id} · {i.name}</p>
                      <p className="text-xs text-muted-foreground">{i.ageMin}–{i.ageMax} år, {i.youthCount} unga · {i.availabilityText}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{i.needsText}</td>
                    <td className="px-3 py-2.5">
                      <input type="number" min={0} max={30} aria-label={`Önskade timmar för ${i.id}`} className="w-16 rounded-md border border-input bg-card px-2 py-1 text-sm tabular-nums" value={i.hoursWanted} onChange={(ev) => setWanted(i.id, Math.max(0, Number(ev.target.value)))} />
                    </td>
                    <td className="px-3 py-2.5">
                      <label className="flex items-center gap-1.5 text-xs">
                        <input type="checkbox" checked={i.gotTimeLastMonth} onChange={(ev) => setFeb(i.id, ev.target.checked)} />
                        {i.gotTimeLastMonth ? "Ja" : "Nej, prioriteras"}
                      </label>
                    </td>
                    <td className="px-3 py-2.5 font-semibold tabular-nums">{s?.got ?? 0} / {i.hoursWanted} h</td>
                    <td className="max-w-md px-5 py-2.5 text-xs text-muted-foreground">{s?.explanation.join(" ") || "Fick allt."}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Veckokalender"
        actions={
          <div className="flex gap-1" role="group" aria-label="Välj vecka">
            {[1, 2, 3, 4].map((w) => (
              <button key={w} type="button" aria-pressed={week === w} onClick={() => setWeek(w)} className={`rounded-md px-2.5 py-1 text-xs font-medium ${week === w ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                Vecka {w}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-7">
          {DAYS.map((d) => (
            <div key={d} className="min-h-28 rounded-lg bg-muted/60 p-2">
              <p className="mb-1.5 text-xs font-semibold capitalize text-muted-foreground">{core.DAY_LABEL[d]}</p>
              <ul className="space-y-1.5">
                {entries
                  .filter((e) => e.week === week && e.day === d)
                  .map((e, i) => (
                    <li key={`${e.bookingId}-${i}`} className={`rounded-md border px-2 py-1.5 text-xs ${e.proposed ? "border-dashed border-border bg-card" : "border-transparent bg-secondary"}`}>
                      <p className="font-semibold tabular-nums">{e.start}–{e.end}</p>
                      <p>{e.employeeId} → {e.initiativeId}</p>
                      {e.proposed && <p className="text-muted-foreground">föreslagen tid</p>}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Heldragna kort är fasta pass ur Excel. Streckade kort är föreslagna tider inom flexibla erbjudanden (M6, M8).</p>
      </Panel>

      <Panel title="Matchningar som kräver uppmärksamhet" actions={<Link to="/admin/matchning" className={btn.ghost}>Alla matchningar</Link>}>
        {unmatchedAdepts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Alla adepter i demodatan har en genomförbar matchning.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {unmatchedAdepts.map((a) => {
              const best = b.group.matrix.filter((x) => x.adeptId === a.id).sort((x, y) => y.score - x.score)[0];
              return (
                <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border px-3 py-2">
                  <span className="font-semibold">{a.anonId}</span>
                  <span className="text-muted-foreground">{best?.blockers[0] ?? "Ingen tillräckligt relevant mentor."}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
