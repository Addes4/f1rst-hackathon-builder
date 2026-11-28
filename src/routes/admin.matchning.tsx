import { createFileRoute } from "@tanstack/react-router";
import { Panel, PageHeader, Badge, btn } from "@/components/bridge/ui";
import { explain, mentorSeats } from "@/lib/bridge/match";
import { useBridge } from "@/lib/bridge/store";
import { DEFAULT_WEIGHTS, type Weights } from "@/lib/bridge/types";

export const Route = createFileRoute("/admin/matchning")({
  head: () => ({ meta: [{ title: "Matchningar – Meant2B" }] }),
  component: AdminMatching,
});

const W_LABEL: Record<keyof Weights, string> = {
  ambition: "Ambitioner och karriärmål",
  experience: "Erfarenhet mot behov",
  interests: "Gemensamma intressen",
  communication: "Kommunikation",
};

function AdminMatching() {
  const b = useBridge();
  const w = b.weights;
  const total = w.ambition + w.experience + w.interests + w.communication;
  const pairs = b.group.pairs;
  const a1 = b.adepts[0];
  const m1 = b.mentors[0];
  const twin = a1 ? { ...a1, id: "TEST", name: "Testperson Annat Namn", anonId: "A-TEST", avatar: { ...a1.avatar, palette: (a1.avatar.palette + 3) % 8, shape: (a1.avatar.shape + 2) % 6 }, age: a1.age + 5 } : null;
  const blind = a1 && m1 && twin ? { a: explain(a1, m1, w).score, b: explain(twin, m1, w).score } : null;

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="Programansvarig · demodata" title="Anonym matchning för hela gruppen">
        Fiktiva demoprofiler, helt åtskilda från den officiella Excel-datan. Gruppen optimeras med min-cost flow: så många genomförbara par som möjligt,
        sedan högsta sammanlagda relevans. Tid, kapacitet och ålder är hårda krav.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="Vikter" actions={<button type="button" className={btn.ghost} onClick={() => b.set("weights", DEFAULT_WEIGHTS)}>Återställ</button>}>
          <div className="space-y-4">
            {(Object.keys(W_LABEL) as (keyof Weights)[]).map((k) => (
              <label key={k} className="block space-y-1">
                <span className="flex justify-between text-sm"><span>{W_LABEL[k]}</span><span className="tabular-nums text-muted-foreground">{total ? Math.round((w[k] / total) * 100) : 0} %</span></span>
                <input type="range" min={0} max={60} value={w[k]} onChange={(e) => b.set("weights", { ...w, [k]: Number(e.target.value) })} className="w-full accent-[#173D32]" />
              </label>
            ))}
          </div>
          {blind && (
            <div className="mt-6 rounded-lg border border-border p-3 text-sm">
              <p className="font-semibold">Blindtest</p>
              <p className="mt-1 text-muted-foreground">Samma relevanta profil med annat namn, annan avatar och annan ålder mot samma mentor:</p>
              <p className="mt-1">{blind.a} poäng och {blind.b} poäng <Badge tone={blind.a === blind.b ? "green" : "fail"}>{blind.a === blind.b ? "Identiskt" : "Skiljer sig"}</Badge></p>
            </div>
          )}
        </Panel>

        <Panel title={`Tilldelning · ${pairs.size} av ${b.adepts.length} adepter matchade`}>
          <div className="-m-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted-foreground">
                <tr><th className="px-5 py-2.5 font-medium">Adept</th><th className="px-3 py-2.5 font-medium">Mentor</th><th className="px-3 py-2.5 font-medium">Relevans</th><th className="px-5 py-2.5 font-medium">Status</th></tr>
              </thead>
              <tbody>
                {b.adepts.map((a) => {
                  const mid = pairs.get(a.id);
                  const m = mid ? b.person(mid) : undefined;
                  const ex = m ? explain(a, m, w) : null;
                  const best = b.group.matrix.filter((x) => x.adeptId === a.id).sort((x, y) => y.score - x.score)[0];
                  const d = m ? b.decisions[b.pairKey(a.id, m.id)] : undefined;
                  return (
                    <tr key={a.id} className="border-b border-border align-top last:border-0">
                      <td className="px-5 py-2.5"><p className="font-semibold">{a.anonId}</p><p className="text-xs text-muted-foreground">{a.careerGoals}</p></td>
                      <td className="px-3 py-2.5">{m ? <><p className="font-semibold">{m.anonId}</p><p className="text-xs text-muted-foreground">{m.currentRole}</p></> : "–"}</td>
                      <td className="px-3 py-2.5 tabular-nums">{ex ? ex.score : best ? <span className="text-muted-foreground">bäst {best.score}</span> : "–"}</td>
                      <td className="px-5 py-2.5 text-xs">
                        {m ? (d?.adept === "accept" && d?.mentor === "accept" ? <Badge tone="green">Bekräftad</Badge> : <Badge>Föreslagen</Badge>) : <span className="text-muted-foreground">{best?.blockers[0] ?? "Ingen relevant mentor ledig"}</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel title="Mentorernas platser">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {b.mentors.map((m) => {
            const used = [...pairs.values()].filter((x) => x === m.id).length;
            const wanted = b.group.matrix.filter((x) => x.mentorId === m.id && x.feasible).sort((x, y) => y.score - x.score).slice(0, 3).filter((x) => x.score >= 50).length;
            return (
              <li key={m.id} className="rounded-lg border border-border px-3 py-2.5 text-sm">
                <p className="font-semibold">{m.anonId} · {m.currentRole}</p>
                <p className="text-muted-foreground">{used} av {mentorSeats(m)} platser · {m.maxHours} h · {wanted} starka kandidater</p>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
