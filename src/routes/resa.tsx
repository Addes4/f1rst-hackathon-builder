import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Bookmark, BookmarkCheck, CheckCircle2, Circle, Pencil, Plus, RefreshCw } from "lucide-react";
import { Badge, Panel, PageHeader, btn, input } from "@/components/bridge/ui";
import { EMPTY_PLAN_STATE, useBridge, type PlanState } from "@/lib/bridge/store";
import type { Feedback, Person } from "@/lib/bridge/types";

export const Route = createFileRoute("/resa")({
  head: () => ({ meta: [{ title: "Mentorskapsresa – Meant2B" }] }),
  component: JourneyPage,
});

function JourneyPage() {
  const b = useBridge();
  const [open, setOpen] = useState(0);
  const [newTopic, setNewTopic] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [fb, setFb] = useState<Omit<Feedback, "meeting" | "at">>({ rating: 4, relevance: 4, match: 4, nextWish: "", closerToGoals: true });
  const [fbSent, setFbSent] = useState(false);

  if (!b.hydrated) return null;
  if (b.role !== "adept" && b.role !== "mentor") return <p className="text-muted-foreground">Mentorskapsresan visas för adepter och mentorer.</p>;
  const meId = b.role === "adept" ? b.adeptId : b.mentorId;
  const me = b.person(meId) as Person;
  const m = b.matchFor(meId);
  if (!m) return <p className="text-muted-foreground">Ingen matchning ännu. <Link to="/matchning" className="underline">Se matchningen</Link>.</p>;
  const adeptId = me.role === "adept" ? me.id : m.other.id;
  const mentorId = me.role === "mentor" ? me.id : m.other.id;
  if (!b.mutual(adeptId, mentorId)) {
    return (
      <div>
        <PageHeader eyebrow="Mentorskapsresa" title="Planen skapas när ni båda har accepterat" />
        <Panel>
          <p className="text-[15px]">Acceptera matchningen först. Då skapas tre möten med samtalsämnen byggda på era profiler.</p>
          <Link to="/matchning" className={`${btn.primary} mt-4`}>Till matchningen</Link>
        </Panel>
      </div>
    );
  }

  const key = b.pairKey(adeptId, mentorId);
  const plan = b.planFor(adeptId, mentorId);
  if (!plan) return null;
  const ps: PlanState = b.plans[key] ?? EMPTY_PLAN_STATE;
  const setPs = (fn: (p: PlanState) => PlanState) => b.update((s) => ({ ...s, plans: { ...s.plans, [key]: fn(s.plans[key] ?? EMPTY_PLAN_STATE) } }));
  const done = Object.values(ps.done).filter(Boolean).length;
  const meeting = plan.meetings[open];
  const feedback = b.feedback[key] ?? [];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Mentorskapsresa" title={`${m.other.role === "mentor" ? "Med" : "Med adepten"} ${m.other.name}`} actions={<Badge tone="lime">{done} av {plan.meetings.length} möten genomförda</Badge>}>
        Planen är ett stöd, inte ett manus. Välj, redigera och lägg till egna ämnen. Ingen AI deltar i, lyssnar på eller spelar in mötena.
      </PageHeader>

      <ol className="grid gap-3 md:grid-cols-3" aria-label="Tidslinje">
        {plan.meetings.map((mt, i) => (
          <li key={mt.index}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-current={open === i ? "step" : undefined}
              className={`w-full rounded-xl border p-4 text-left transition-colors ${open === i ? "border-primary bg-card" : "border-border bg-card hover:border-foreground/30"}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Möte {mt.index} · {mt.minutes} min</span>
                {ps.done[i] ? <CheckCircle2 size={18} className="text-[var(--status-pass)]" aria-label="Genomfört" /> : <Circle size={18} className="text-muted-foreground" aria-label="Ej genomfört" />}
              </div>
              <p className="mt-1.5 font-semibold">{mt.title}</p>
              <div className="mt-3 h-1 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: ps.done[i] ? "100%" : open === i ? "40%" : "0%" }} /></div>
            </button>
          </li>
        ))}
      </ol>

      {meeting && (
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <Panel title={`Möte ${meeting.index}: ${meeting.title}`} actions={
            <button type="button" className={btn.ghost} onClick={() => setPs((p) => ({ ...p, done: { ...p.done, [open]: !p.done[open] } }))}>
              {ps.done[open] ? "Markera som ej genomfört" : "Markera som genomfört"}
            </button>
          }>
            <p className="text-[15px]"><span className="font-semibold">Mål:</span> {meeting.goal}</p>
            <h3 className="mb-2 mt-5 text-sm font-bold">Samtalsämnen</h3>
            <ul className="space-y-1.5">
              {[...meeting.topics, ...(ps.custom[open] ?? []).map((t, j) => ({ id: `custom-${open}-${j}`, text: t }))].map((t) => (
                <li key={t.id} className="flex items-start gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                  <button type="button" aria-label={ps.saved[t.id] ? "Ta bort från valda" : "Välj ämnet"} onClick={() => setPs((p) => ({ ...p, saved: { ...p.saved, [t.id]: !p.saved[t.id] } }))} className="mt-0.5">
                    {ps.saved[t.id] ? <BookmarkCheck size={16} className="text-primary" /> : <Bookmark size={16} className="text-muted-foreground" />}
                  </button>
                  {editing === t.id ? (
                    <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); setPs((p) => ({ ...p, edits: { ...p.edits, [t.id]: editText } })); setEditing(null); }}>
                      <input className={`${input} py-1`} value={editText} onChange={(e) => setEditText(e.target.value)} aria-label="Redigera ämne" />
                      <button type="submit" className={btn.secondary}>Spara</button>
                    </form>
                  ) : (
                    <>
                      <span className="flex-1">{ps.edits[t.id] ?? t.text}</span>
                      <button type="button" aria-label="Redigera" onClick={() => { setEditing(t.id); setEditText(ps.edits[t.id] ?? t.text); }}><Pencil size={14} className="text-muted-foreground" /></button>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!newTopic.trim()) return; setPs((p) => ({ ...p, custom: { ...p.custom, [open]: [...(p.custom[open] ?? []), newTopic.trim()] } })); setNewTopic(""); }}>
              <input className={input} placeholder="Lägg till ett eget ämne" value={newTopic} onChange={(e) => setNewTopic(e.target.value)} aria-label="Nytt ämne" />
              <button type="submit" className={btn.secondary}><Plus size={16} aria-hidden /> Lägg till</button>
            </form>

            <h3 className="mb-2 mt-6 text-sm font-bold">Diskussionsfrågor</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm">{meeting.questions.map((q) => <li key={q}>{q}</li>)}</ul>

            <h3 className="mb-2 mt-6 text-sm font-bold">Alternativa samtalsämnen</h3>
            <ul className="space-y-1.5 text-sm">
              {meeting.alternatives.map((a) => (
                <li key={a.id} className="flex items-start gap-2">
                  <button type="button" aria-label="Välj ämnet" onClick={() => setPs((p) => ({ ...p, saved: { ...p.saved, [a.id]: !p.saved[a.id] } }))}>
                    {ps.saved[a.id] ? <BookmarkCheck size={16} className="text-primary" /> : <Bookmark size={16} className="text-muted-foreground" />}
                  </button>
                  {a.text}
                </li>
              ))}
            </ul>
          </Panel>

          <div className="space-y-6">
            <Panel title="Agenda">
              <ul className="space-y-2">
                {meeting.agenda.map((a) => (
                  <li key={a.label} className="flex items-center gap-3 text-sm">
                    <span className="w-12 shrink-0 tabular-nums text-muted-foreground">{a.minutes} min</span>
                    <div className="h-2 rounded-full bg-secondary" style={{ width: `${a.minutes * 2}px` }} />
                    <span>{a.label}</span>
                  </li>
                ))}
              </ul>
              {plan.notes.length > 0 && <ul className="mt-4 space-y-1 text-xs text-muted-foreground">{plan.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
            </Panel>
            <Panel title="Förberedelser och uppgifter">
              <ul className="list-disc space-y-1 pl-5 text-sm">{[...meeting.preparation, ...meeting.tasks].map((t) => <li key={t}>{t}</li>)}</ul>
              <p className="mt-3 text-sm"><span className="font-semibold">Önskat resultat:</span> {meeting.outcome}</p>
            </Panel>
            <Panel title="Frivillig feedback efter mötet">
              {fbSent ? (
                <p className="text-sm">Tack. Nästa möte har uppdaterats med dina önskemål. Din feedback visas inte ordagrant för den andra.</p>
              ) : (
                <form className="space-y-3 text-sm" onSubmit={(e) => {
                  e.preventDefault();
                  b.update((s) => ({ ...s, feedback: { ...s.feedback, [key]: [...(s.feedback[key] ?? []), { ...fb, meeting: open + 1, at: new Date().toISOString() }] } }));
                  setFbSent(true);
                }}>
                  {([["rating", "Hur givande var mötet?"], ["relevance", "Hur relevanta var samtalsämnena?"], ["match", "Hur upplever du matchningen?"]] as const).map(([k, label]) => (
                    <label key={k} className="flex items-center justify-between gap-3">
                      <span>{label}</span>
                      <select className="rounded-md border border-input bg-card px-2 py-1" value={fb[k]} onChange={(e) => setFb({ ...fb, [k]: Number(e.target.value) })}>
                        {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </label>
                  ))}
                  <label className="block space-y-1">
                    <span>Vad vill du diskutera nästa gång?</span>
                    <input className={input} value={fb.nextWish} onChange={(e) => setFb({ ...fb, nextWish: e.target.value })} />
                  </label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={fb.closerToGoals} onChange={(e) => setFb({ ...fb, closerToGoals: e.target.checked })} /> Mötet tog mig närmare mina mål</label>
                  <button type="submit" className={btn.primary}>Skicka feedback</button>
                </form>
              )}
              {feedback.length > 0 && <p className="mt-3 text-xs text-muted-foreground">{feedback.length} feedback sparad. Planen anpassas automatiskt.</p>}
            </Panel>
            <Panel title="Lärdomar">
              <textarea className={input} rows={3} placeholder="Spara det viktigaste du tar med dig" value={ps.lessons} onChange={(e) => setPs((p) => ({ ...p, lessons: e.target.value }))} aria-label="Lärdomar" />
              <button type="button" className={`${btn.ghost} mt-3`} onClick={() => { b.decide(adeptId, mentorId, me.role, "decline"); }}>
                <RefreshCw size={14} aria-hidden /> Begär diskret en ny matchning
              </button>
            </Panel>
          </div>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Planen är skapad av Meant2Bs regelbaserade planmotor utifrån era profiler och er feedback. AI-tjänsten är inte ansluten i demoläget, och planen innehåller inget som inte står i profilerna.</p>
    </div>
  );
}
