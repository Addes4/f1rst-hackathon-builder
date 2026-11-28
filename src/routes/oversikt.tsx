import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ShieldCheck, Target } from "lucide-react";
import * as core from "@/engine/core";
import { AnonymousMark, BridgeAvatar } from "@/components/bridge/BridgeAvatar";
import { Badge, Panel, PageHeader, Stat, btn } from "@/components/bridge/ui";
import { mentorSeats } from "@/lib/bridge/match";
import { EMPTY_PLAN_STATE, useBridge } from "@/lib/bridge/store";
import type { Person } from "@/lib/bridge/types";

export const Route = createFileRoute("/oversikt")({
  head: () => ({ meta: [{ title: "Översikt – Meant2B" }] }),
  component: Overview,
});

function Overview() {
  const b = useBridge();
  if (!b.hydrated) return null;
  if (b.role === "initiativ") return <InitiativeDashboard />;
  if (b.role === "admin") return <p>Programansvarigs översikt finns under <Link to="/admin" className="underline">Programansvarig</Link>.</p>;
  return <PersonDashboard />;
}

function PersonDashboard() {
  const b = useBridge();
  const meId = b.role === "adept" ? b.adeptId : b.mentorId;
  const me = b.person(meId) as Person;
  const m = b.matchFor(meId);
  const adeptId = me.role === "adept" ? me.id : m?.other.id;
  const mentorId = me.role === "mentor" ? me.id : m?.other.id;
  const mutual = adeptId && mentorId ? b.mutual(adeptId, mentorId) : false;
  const plan = mutual && adeptId && mentorId ? b.planFor(adeptId, mentorId) : null;
  const ps = adeptId && mentorId ? (b.plans[b.pairKey(adeptId, mentorId)] ?? EMPTY_PLAN_STATE) : EMPTY_PLAN_STATE;
  const nextIndex = plan ? plan.meetings.findIndex((_, i) => !ps.done[i]) : -1;
  const next = plan && nextIndex >= 0 ? plan.meetings[nextIndex] : null;
  const used = me.role === "mentor" ? [...b.group.pairs.values()].filter((x) => x === me.id).length : 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-5 rounded-xl border border-border bg-card p-6">
        <BridgeAvatar config={me.avatar} size={72} />
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">Välkommen tillbaka</p>
          <h1 className="text-3xl">Hej {me.name.split(" ")[0]}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">{me.role === "adept" ? me.careerGoals : me.ambitions}</p>
        </div>
        <Link to="/profil" className={btn.secondary}>Redigera profil och avatar</Link>
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title={me.role === "adept" ? "Rekommenderad mentor" : "Rekommenderad adept"} className="lg:col-span-2">
          {m ? (
            <div className="flex flex-wrap items-start gap-5">
              {mutual ? <BridgeAvatar config={m.other.avatar} size={56} /> : <AnonymousMark size={56} />}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-baseline gap-3">
                  <p className="font-[Manrope] text-xl font-bold">{mutual ? m.other.name : m.other.anonId}</p>
                  <Badge tone="lime">{m.ex.score} i relevans</Badge>
                  {!mutual && <Badge>Anonym tills ni båda accepterat</Badge>}
                </div>
                <p className="text-[15px] leading-relaxed">{m.ex.text}</p>
                <Link to="/matchning" className={btn.primary}>{mutual ? "Visa matchningen" : "Granska och svara"} <ArrowRight size={16} aria-hidden /></Link>
              </div>
            </div>
          ) : (
            <p className="text-[15px] text-muted-foreground">{me.age < 18 ? "Du är under 18. Ditt initiativ bokar gruppaktiviteter åt dig i Nätverket." : "Ingen genomförbar matchning just nu. Se Nätverket för kortare aktiviteter."}</p>
          )}
        </Panel>
        <Panel title={me.role === "mentor" ? "Din tid" : "Ditt nästa möte"}>
          {me.role === "mentor" ? (
            <div className="space-y-4">
              <Stat label="Erbjuden tid" value={`${me.maxHours ?? 0} h`} hint="för hela programmet" />
              <Stat label="Platser" value={`${used} av ${mentorSeats(me)}`} hint="ett program är tre möten à 90 min" />
            </div>
          ) : next ? (
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={14} aria-hidden /> Möte {next.index} · {next.minutes} min · {m?.ex.times[0]}</p>
              <p className="font-semibold">{next.title}</p>
              <p className="text-sm text-muted-foreground">Förbered: {next.preparation[0]}</p>
              <Link to="/resa" className={btn.secondary}>Öppna agendan</Link>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Möten planeras när matchningen är bekräftad.</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Mentorskapsresa">
          {plan ? (
            <ol className="space-y-3">
              {plan.meetings.map((mt, i) => (
                <li key={mt.index} className="flex items-center gap-3">
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${ps.done[i] ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>{mt.index}</span>
                  <span className={ps.done[i] ? "text-muted-foreground line-through" : ""}>{mt.title}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">Din personliga plan med tre möten skapas när ni båda har accepterat matchningen.</p>
          )}
        </Panel>
        <Panel title={me.role === "adept" ? "Mål och nästa steg" : "Publicerade aktiviteter"}>
          {me.role === "adept" ? (
            <ul className="space-y-2 text-sm">
              {(m?.ex.goals ?? [me.careerGoals]).map((g) => <li key={g} className="flex items-start gap-2"><Target size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden />{g}</li>)}
              {me.needsPaidJob && <li className="flex items-start gap-2"><Target size={15} className="mt-0.5 shrink-0 text-primary" aria-hidden />Boka cv-granskning eller intervjuträning i Nätverket</li>}
            </ul>
          ) : (
            <div className="flex flex-wrap gap-1.5">{(me.activities ?? []).map((a) => <Badge key={a} tone="green">{a}</Badge>)}</div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function InitiativeDashboard() {
  const b = useBridge();
  const { data, result } = b.official;
  const ini = data.initiatives.find((i) => i.id === b.initiativeId);
  if (!ini) return null;
  const s = result.initiatives.find((x) => x.initiativeId === ini.id);
  const bookings = result.bookings.filter((x) => x.initiativeId === ini.id);
  const eligible = data.employees.filter((e) => !e.cancelled && e.sessions.some((ss) => core.checkPair(e, ss, ini).ok));
  const leader = { I1: "Samira, ledare", I2: "Jonas, tränare", I3: "Hanna, programledare", I4: "Ali, klubbledare", I5: "Eva, handledare" }[ini.id as "I1"] ?? "Ansvarig ledare";

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={`Initiativ · ${ini.id}`} title={ini.name}>
        {ini.ageMin}–{ini.ageMax} år, {ini.youthCount} unga. Behov: {ini.needsText.toLowerCase()}. Kan träffas: {ini.availabilityText.toLowerCase()}. Ansvarig ledare: {leader} (fiktiv).
      </PageHeader>
      <section className="grid grid-cols-2 gap-6 rounded-xl border border-border bg-card p-6 lg:grid-cols-4">
        <Stat label="Önskade timmar" value={`${ini.hoursWanted} h`} />
        <Stat label="Tilldelade timmar" value={`${s?.got ?? 0} h`} />
        <Stat label="På väntelista" value={`${Math.max(0, ini.hoursWanted - (s?.got ?? 0))} h`} />
        <Stat label="Medarbetare som passar" value={eligible.length} />
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Bokade gruppaktiviteter">
          {bookings.length === 0 ? <p className="text-sm text-muted-foreground">Inga bokningar.</p> : (
            <ul className="divide-y divide-border">
              {bookings.map((bk) => {
                const emp = data.employees.find((e) => e.id === bk.employeeId);
                const g = emp ? core.subgroups(emp, ini) : null;
                return (
                  <li key={bk.id} className="py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold">{emp?.offerText} · {bk.employeeId}</p>
                      <span className="text-sm tabular-nums">{bk.hours} h</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{bk.timeLabel} · deltagare: {g?.participating ?? ini.youthCount} av {ini.youthCount}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {bk.safetyNotes.map((n) => <Badge key={n}><ShieldCheck size={11} aria-hidden /> {n.replace(/ \(säkerhetsregel \d\)/, "")}</Badge>)}
                      {bk.warnings.map((w) => <Badge key={w} tone="warn">{w}</Badge>)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title="Väntelista och skäl">
            <ul className="list-disc space-y-1 pl-5 text-sm">{(s?.explanation.length ? s.explanation : ["Allt ni bad om är tilldelat."]).map((e) => <li key={e}>{e}</li>)}</ul>
          </Panel>
          <Panel title="Säkerhetskontroller">
            <ul className="space-y-1.5 text-sm">
              {ini.ageMin < 18 ? (
                <>
                  <li className="flex gap-2"><ShieldCheck size={15} className="text-[var(--status-pass)]" aria-hidden /> Initiativet bokar åt deltagarna</li>
                  <li className="flex gap-2"><ShieldCheck size={15} className="text-[var(--status-pass)]" aria-hidden /> Alla möten i grupp med ansvarig ledare</li>
                  <li className="flex gap-2"><ShieldCheck size={15} className="text-[var(--status-pass)]" aria-hidden /> Plats: arbetsplatsen eller digitalt med initiativet närvarande</li>
                  <li className="flex gap-2"><ShieldCheck size={15} className="text-[var(--status-pass)]" aria-hidden /> Inga individuella möten när ålder inte är verifierad</li>
                </>
              ) : (
                <li className="flex gap-2"><ShieldCheck size={15} className="text-[var(--status-pass)]" aria-hidden /> Alla deltagare är över 18 år</li>
              )}
            </ul>
            <Link to="/natverket" className={`${btn.secondary} mt-4`}>Boka fler aktiviteter</Link>
          </Panel>
        </div>
      </div>
    </div>
  );
}
