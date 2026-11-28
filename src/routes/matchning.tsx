import { Link, createFileRoute } from "@tanstack/react-router";
import { Check, CircleSlash, Clock, Lock, ShieldCheck, X } from "lucide-react";
import { AnonymousMark, BridgeAvatar } from "@/components/bridge/BridgeAvatar";
import { Badge, Meter, Panel, PageHeader, btn } from "@/components/bridge/ui";
import { useBridge } from "@/lib/bridge/store";
import type { MatchExplanation, Person } from "@/lib/bridge/types";

export const Route = createFileRoute("/matchning")({
  head: () => ({ meta: [{ title: "Min matchning – Meant2B" }] }),
  component: MatchPage,
});

function SharedGraph({ ex }: { ex: MatchExplanation }) {
  const items = [...ex.sharedInterests, ...ex.sharedAmbitions].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5);
  if (items.length === 0) return null;
  const h = 56 + items.length * 40;
  return (
    <svg viewBox={`0 0 520 ${h}`} className="h-auto w-full" role="img" aria-label={`Gemensamt: ${items.join(", ")}`}>
      {items.map((label, i) => {
        const y = 40 + i * 40;
        return (
          <g key={label}>
            <path d={`M60 ${h / 2} C 140 ${h / 2}, 150 ${y}, 190 ${y}`} stroke="#173D32" strokeOpacity={0.3} fill="none" strokeWidth={1.5} />
            <path d={`M330 ${y} C 370 ${y}, 380 ${h / 2}, 460 ${h / 2}`} stroke="#173D32" strokeOpacity={0.3} fill="none" strokeWidth={1.5} />
            <rect x={190} y={y - 14} width={140} height={28} rx={7} fill={i === 0 ? "#D5ED9F" : "#FFFFFF"} stroke="#E2E7E0" />
            <text x={260} y={y + 4} textAnchor="middle" fontSize="12" fontFamily="Inter, sans-serif" fill="#17231E">{label.length > 22 ? `${label.slice(0, 21)}…` : label}</text>
          </g>
        );
      })}
      {[60, 460].map((x) => (
        <g key={x}>
          <circle cx={x} cy={h / 2} r={22} fill="#FFFFFF" stroke="#173D32" strokeWidth={2} />
          <circle cx={x} cy={h / 2} r={4} fill="#173D32" />
        </g>
      ))}
    </svg>
  );
}

function MatchPage() {
  const b = useBridge();
  if (!b.hydrated) return null;
  if (b.role !== "adept" && b.role !== "mentor") {
    return <p className="text-muted-foreground">Matchningen visas för adepter och mentorer. Byt roll i menyn, eller se <Link to="/admin/matchning" className="underline">alla matchningar</Link>.</p>;
  }
  const meId = b.role === "adept" ? b.adeptId : b.mentorId;
  const me = b.person(meId) as Person;
  const m = b.matchFor(meId);

  if (me.role === "adept" && me.age < 18) {
    return (
      <div>
        <PageHeader eyebrow="Min matchning" title="Ditt mentorskap ordnas via ditt initiativ" />
        <Panel>
          <p className="text-[15px]">
            Du är under 18. Individuellt mentorskap är tillåtet först från 18 år, och du bokar inte själv. Ditt initiativ, till exempel din kodklubb,
            bokar gruppaktiviteter åt dig där en ansvarig ledare är med. Se aktiviteterna i <Link to="/natverket" className="underline">Nätverket</Link>.
          </p>
        </Panel>
      </div>
    );
  }

  if (!m) {
    const best = b.group.matrix.filter((x) => (me.role === "adept" ? x.adeptId === meId : x.mentorId === meId)).sort((x, y) => y.score - x.score)[0];
    return (
      <div>
        <PageHeader eyebrow="Min matchning" title="Ingen genomförbar matchning just nu" />
        <Panel>
          <p className="text-[15px]">{best ? `Den mest relevanta profilen (${best.score} poäng) kan inte genomföras: ${best.blockers.join(" ") || "platserna är redan fördelade i gruppen."}` : "Inga profiler är tillräckligt relevanta ännu."}</p>
          <p className="mt-2 text-sm text-muted-foreground">Uppdatera din tillgänglighet i profilen eller boka en kortare aktivitet i Nätverket under tiden.</p>
          <div className="mt-4 flex gap-2">
            <Link to="/profil" className={btn.secondary}>Ändra tillgänglighet</Link>
            <Link to="/natverket" className={btn.primary}>Till Nätverket</Link>
          </div>
        </Panel>
      </div>
    );
  }

  const { other, ex } = m;
  const adeptId = me.role === "adept" ? me.id : other.id;
  const mentorId = me.role === "mentor" ? me.id : other.id;
  const decision = b.decisions[b.pairKey(adeptId, mentorId)] ?? {};
  const mySide = me.role;
  const otherSide = me.role === "adept" ? "mentor" : "adept";
  const mutual = b.mutual(adeptId, mentorId);
  const safety = [
    { ok: decision.adept === "accept" && decision.mentor === "accept", label: "Båda har bekräftat matchningen" },
    { ok: !!(me.role === "mentor" ? me.verified : other.verified), label: "Mentorn är verifierad" },
    { ok: (me.role === "adept" ? me.age : other.age) >= 18, label: "Adepten är 18 år eller äldre (individuellt mentorskap)" },
    { ok: true, label: "Inga kontaktuppgifter delas via plattformen" },
  ];
  const revealed = safety.every((s) => s.ok);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Min matchning" title={me.role === "adept" ? "Din rekommenderade mentor" : "Din rekommenderade adept"}>
        Matchningen är optimerad för hela gruppen, så att ingen populär mentor får alla. Under matchningen visas bara ett anonymt id.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section className="rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-6">
            <div className="flex items-center gap-4">
              {revealed ? <BridgeAvatar config={other.avatar} size={64} /> : <AnonymousMark size={64} />}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{other.role === "mentor" ? "Mentor" : "Adept"} · {revealed ? "identitet bekräftad" : "anonym"}</p>
                <p className="font-[Manrope] text-2xl font-bold">{revealed ? other.name : other.anonId}</p>
                <p className="text-sm text-muted-foreground">{other.role === "mentor" ? other.currentRole : other.education}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-[Manrope] text-4xl font-extrabold tabular-nums">{ex.score}</p>
              <p className="text-xs text-muted-foreground">relevans av 100</p>
            </div>
          </div>
          <div className="space-y-6 p-6">
            <div>
              <h2 className="mb-2 text-[15px] font-bold">Varför ni passar ihop</h2>
              <p className="text-[15px] leading-relaxed">{ex.text}</p>
              <p className="mt-2 text-xs text-muted-foreground">Förklaringen skapas av Meant2Bs regelbaserade matchningsmotor i demoläget och bygger bara på det som står i era profiler.</p>
            </div>
            <SharedGraph ex={ex} />
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <h3 className="mb-1.5 text-sm font-bold">Gemensamma intressen</h3>
                <div className="flex flex-wrap gap-1.5">{ex.sharedInterests.length ? ex.sharedInterests.map((s) => <Badge key={s} tone="green">{s}</Badge>) : <span className="text-sm text-muted-foreground">Inga direkt gemensamma</span>}</div>
              </div>
              <div>
                <h3 className="mb-1.5 text-sm font-bold">Gemensamma ambitioner</h3>
                <div className="flex flex-wrap gap-1.5">{ex.sharedAmbitions.map((s) => <Badge key={s}>{s}</Badge>)}</div>
              </div>
              <div>
                <h3 className="mb-1.5 text-sm font-bold">Mentorns erfarenhet kompletterar</h3>
                <ul className="list-disc space-y-0.5 pl-5 text-sm">{ex.complements.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
              <div>
                <h3 className="mb-1.5 text-sm font-bold">Utvecklingsområden</h3>
                <ul className="list-disc space-y-0.5 pl-5 text-sm">{ex.devAreas.length ? ex.devAreas.map((c) => <li key={c}>{c}</li>) : <li>Formuleras på första mötet</li>}</ul>
              </div>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <Panel title="Poängens delar">
            <div className="space-y-3">
              {ex.parts.map((p) => (
                <Meter key={p.key} label={`${p.label} · ${b.weights[p.key]} %`} value={p.value} />
              ))}
            </div>
          </Panel>
          <Panel title="Kompatibla mötestider">
            <ul className="space-y-1.5 text-sm">{ex.times.map((t) => <li key={t} className="flex items-center gap-2"><Clock size={14} aria-hidden /> {t}</li>)}</ul>
          </Panel>
          <Panel title="Föreslagna mål">
            <ol className="list-decimal space-y-1 pl-5 text-sm">{ex.goals.map((g) => <li key={g}>{g}</li>)}</ol>
          </Panel>
        </div>
      </div>

      <Panel title="Bekräftelse">
        <div className="flex flex-wrap items-center gap-3">
          {decision[mySide] === "accept" ? (
            <Badge tone="green"><Check size={12} aria-hidden /> Du har accepterat</Badge>
          ) : (
            <>
              <button type="button" className={btn.primary} onClick={() => { b.decide(adeptId, mentorId, mySide, "accept"); b.notify(other.id, `${me.anonId} har accepterat er matchning.`); }}>
                <Check size={16} aria-hidden /> Acceptera matchningen
              </button>
              <button type="button" className={btn.secondary} onClick={() => { b.decide(adeptId, mentorId, mySide, "decline"); }}>
                <X size={16} aria-hidden /> Avböj diskret
              </button>
            </>
          )}
          <span className="text-sm text-muted-foreground">
            {otherSide === "mentor" ? "Mentorn" : "Adepten"}: {decision[otherSide] === "accept" ? "har accepterat" : "har inte svarat än"}
          </span>
          {decision[mySide] === "accept" && decision[otherSide] !== "accept" && (
            <button type="button" className={btn.ghost} onClick={() => b.decide(adeptId, mentorId, otherSide, "accept")}>
              Låt {otherSide === "mentor" ? "mentorn" : "adepten"} svara (demo)
            </button>
          )}
        </div>
        <ul className="mt-5 grid gap-2 sm:grid-cols-2">
          {safety.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-sm">
              {s.ok ? <ShieldCheck size={16} className="text-[var(--status-pass)]" aria-hidden /> : <Lock size={16} className="text-muted-foreground" aria-hidden />}
              {s.label}
            </li>
          ))}
        </ul>
        {mutual && revealed ? (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-secondary px-4 py-3">
            <p className="text-sm text-secondary-foreground">Matchningen är bekräftad. Identitet och avatar visas nu för er båda. Er mentorskapsplan är klar.</p>
            <Link to="/resa" className={btn.primary}>Öppna mentorskapsresan</Link>
          </div>
        ) : (
          <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground"><CircleSlash size={13} aria-hidden /> Identitet och avatar visas först när båda har accepterat och säkerhetskontrollerna är klara.</p>
        )}
      </Panel>
    </div>
  );
}
