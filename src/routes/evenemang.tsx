import { useCallback, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, MapPin, Plus, ShieldCheck, Users, X } from "lucide-react";
import { EventMap } from "@/components/bridge/EventMap";
import { Badge, PageHeader, btn, input } from "@/components/bridge/ui";
import { canAttend, restrictionLabel, SCHOOL_OPTIONS, seatsLeft, type Attendee } from "@/lib/bridge/events";
import { useBridge } from "@/lib/bridge/store";
import type { NetworkEvent, Restriction } from "@/lib/bridge/types";

export const Route = createFileRoute("/evenemang")({
  head: () => ({ meta: [{ title: "Evenemang – Meant2B" }] }),
  component: EventsPage,
});

const WD = ["sön", "mån", "tis", "ons", "tor", "fre", "lör"];
const MO = ["jan", "feb", "mars", "apr", "maj", "juni", "juli", "aug", "sep", "okt", "nov", "dec"];
function formatDate(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return `${date} ${time}`;
  return `${WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MO[m - 1]} · ${time}`;
}

type Kind = Restriction["kind"];

function EventsPage() {
  const b = useBridge();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [participants, setParticipants] = useState<number | null>(null);

  const [title, setTitle] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("2026-12-15");
  const [time, setTime] = useState("17:00");
  const [place, setPlace] = useState("");
  const [capacity, setCapacity] = useState(20);
  const [kind, setKind] = useState<Kind>("alla");
  const [school, setSchool] = useState("HHS");
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(25);
  const [role, setRole] = useState<"adept" | "mentor">("adept");
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const onPick = useCallback((lat: number, lng: number) => setPoint({ lat, lng }), []);

  if (!b.hydrated) return null;

  const ini = b.official.data.initiatives.find((i) => i.id === b.initiativeId);
  const who: Attendee | null =
    b.role === "adept" || b.role === "mentor"
      ? (() => {
          const p = b.person(b.role === "adept" ? b.adeptId : b.mentorId);
          return p ? { kind: "person" as const, person: p } : null;
        })()
      : b.role === "initiativ" && ini
        ? { kind: "initiative" as const, initiative: ini }
        : null;
  const myId = who ? (who.kind === "person" ? who.person.id : who.initiative.id) : "";
  const groupSize = who?.kind === "initiative" ? who.initiative.youthCount : 1;

  const sorted = [...b.events].sort((x, y) => `${x.date}${x.time}`.localeCompare(`${y.date}${y.time}`));
  const visible = onlyMine ? sorted.filter((e) => canAttend(e, who).ok) : sorted;

  const toggle = (ev: NetworkEvent) => {
    const list = b.eventSignups[ev.id] ?? [];
    const mine = list.find((s) => s.by === myId);
    if (mine) {
      b.update((s) => ({ ...s, eventSignups: { ...s.eventSignups, [ev.id]: list.filter((x) => x.by !== myId) } }));
      setNotice(`Avanmäld från "${ev.title}".`);
      return;
    }
    const n = who?.kind === "initiative" ? Math.max(1, Math.min(participants ?? groupSize, groupSize)) : 1;
    const status = seatsLeft(ev, list) >= n ? "anmäld" : "reserv";
    b.update((s) => ({ ...s, eventSignups: { ...s.eventSignups, [ev.id]: [...list, { by: myId, participants: n, status }] } }));
    b.notify(myId, status === "anmäld" ? `Anmäld till ${ev.title} (${n} ${n === 1 ? "plats" : "platser"}).` : `${ev.title} är fullt. Ni står på reservlistan.`);
    setNotice(status === "anmäld" ? `${n === 1 ? "Du är anmäld" : `${n} deltagare är anmälda`} till "${ev.title}".` : `"${ev.title}" har inte ${n} lediga platser. Ni står på reservlistan.`);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !organizer.trim() || !place.trim()) return setError("Fyll i titel, arrangör och plats.");
    if (!point) return setError("Klicka på kartan för att välja var evenemanget är.");
    if (capacity < 1) return setError("Antal platser måste vara minst 1.");
    if (kind === "alder" && minAge > maxAge) return setError("Åldersgränsen är ogiltig.");
    const restriction: Restriction = kind === "skola" ? { kind, school } : kind === "alder" ? { kind, min: minAge, max: maxAge } : kind === "roll" ? { kind, role } : { kind: "alla" };
    const created: NetworkEvent = {
      id: `egen-${Date.now()}`, title: title.trim(), organizer: organizer.trim(), description: description.trim(), date, time, place: place.trim(),
      lat: point.lat, lng: point.lng, capacity, takenSeats: 0, restriction, createdByMe: true,
    };
    b.update((s) => ({ ...s, createdEvents: [...s.createdEvents, created] }));
    b.notify("alla", `Nytt evenemang: ${created.title} (${restrictionLabel(restriction).toLowerCase()}).`);
    setCreating(false);
    setActiveId(created.id);
    setNotice(`"${created.title}" är publicerat på kartan.`);
    setTitle(""); setDescription(""); setPlace(""); setPoint(null); setError(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nätverket · N2"
        title="Evenemang"
        actions={
          <button type="button" className={creating ? btn.secondary : btn.primary} onClick={() => setCreating((c) => !c)}>
            {creating ? <><X size={16} aria-hidden /> Stäng</> : <><Plus size={16} aria-hidden /> Skapa evenemang</>}
          </button>
        }
      >
        Nätverksträffar, branschevent och yrkesmöten på kartan. Vem som helst kan skapa ett evenemang och bestämma vem som får anmäla sig, till exempel
        bara studenter från en viss skola. Unga under 18 anmäls av sitt initiativ.
      </PageHeader>

      {notice && <p role="status" className="rounded-lg border border-border bg-card px-4 py-3 text-sm">{notice}</p>}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-2 lg:sticky lg:top-6 lg:self-start">
          <EventMap events={visible} activeId={activeId} onSelect={setActiveId} picking={creating} draft={creating ? point : null} onPick={onPick} />
          <p className="text-xs text-muted-foreground">{creating ? "Klicka på kartan för att placera evenemanget." : `${visible.length} evenemang. Klicka på en punkt för detaljer.`}</p>
        </div>

        <div className="space-y-4">
          {creating ? (
            <form onSubmit={submit} className="space-y-4 rounded-xl border border-border bg-card p-5" noValidate>
              <h2 className="text-lg">Nytt evenemang</h2>
              <label className="block space-y-1"><span className="text-sm font-semibold">Titel</span><input className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="t.ex. Fika med folk från tech" /></label>
              <label className="block space-y-1"><span className="text-sm font-semibold">Arrangör</span><input className={input} value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="Förening, företag eller skola" /></label>
              <label className="block space-y-1"><span className="text-sm font-semibold">Beskrivning</span><textarea rows={3} className={input} value={description} onChange={(e) => setDescription(e.target.value)} /></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1"><span className="text-sm font-semibold">Datum</span><input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></label>
                <label className="block space-y-1"><span className="text-sm font-semibold">Tid</span><input type="time" className={input} value={time} onChange={(e) => setTime(e.target.value)} /></label>
              </div>
              <div className="grid grid-cols-[1fr_110px] gap-3">
                <label className="block space-y-1"><span className="text-sm font-semibold">Plats</span><input className={input} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Adress eller lokal" /></label>
                <label className="block space-y-1"><span className="text-sm font-semibold">Platser</span><input type="number" min={1} className={input} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} /></label>
              </div>
              <p className="text-xs text-muted-foreground">{point ? `Plats vald på kartan (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}).` : "Ingen plats vald på kartan än."}</p>
              <label className="block space-y-1">
                <span className="text-sm font-semibold">Vem får anmäla sig?</span>
                <select className={input} value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                  <option value="alla">Alla</option>
                  <option value="skola">Bara studenter från en skola</option>
                  <option value="alder">Bara en viss ålder</option>
                  <option value="roll">Bara mentorer eller bara adepter</option>
                </select>
              </label>
              {kind === "skola" && (
                <select aria-label="Skola" className={input} value={school} onChange={(e) => setSchool(e.target.value)}>
                  {SCHOOL_OPTIONS.map((s) => <option key={s}>{s}</option>)}
                </select>
              )}
              {kind === "alder" && (
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" aria-label="Från ålder" className={input} value={minAge} onChange={(e) => setMinAge(Number(e.target.value))} />
                  <input type="number" aria-label="Till ålder" className={input} value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value))} />
                </div>
              )}
              {kind === "roll" && (
                <select aria-label="Roll" className={input} value={role} onChange={(e) => setRole(e.target.value as "adept" | "mentor")}>
                  <option value="adept">Bara adepter</option>
                  <option value="mentor">Bara mentorer</option>
                </select>
              )}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <button type="submit" className={btn.primary}>Publicera evenemang</button>
            </form>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
                  Visa bara evenemang {who?.kind === "initiative" ? `${who.initiative.id} kan anmäla sig till` : "jag kan anmäla mig till"}
                </label>
                {who?.kind === "initiative" && (
                  <label className="flex items-center gap-2 text-sm">
                    Deltagare
                    <input type="number" min={1} max={groupSize} className="w-16 rounded-md border border-input bg-card px-2 py-1" value={participants ?? groupSize} onChange={(e) => setParticipants(Number(e.target.value))} />
                  </label>
                )}
              </div>
              <ul className="space-y-3">
                {visible.map((ev) => {
                  const list = b.eventSignups[ev.id] ?? [];
                  const mine = list.find((s) => s.by === myId);
                  const access = canAttend(ev, who);
                  const left = seatsLeft(ev, list);
                  const active = ev.id === activeId;
                  return (
                    <li key={ev.id} className={`rounded-xl border bg-card p-4 transition-colors ${active ? "border-primary" : "border-border"}`}>
                      <button type="button" className="w-full text-left" onClick={() => setActiveId(ev.id)} aria-expanded={active}>
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays size={13} aria-hidden /> {formatDate(ev.date, ev.time)}</p>
                        <h2 className="mt-1 text-[17px]">{ev.title}</h2>
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin size={13} aria-hidden /> {ev.organizer} · {ev.place}</p>
                      </button>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <Badge tone={ev.restriction.kind === "alla" ? "green" : "neutral"}>{restrictionLabel(ev.restriction)}</Badge>
                        <Badge tone={left > 0 ? "neutral" : "warn"}><Users size={11} aria-hidden /> {left > 0 ? `${left} av ${ev.capacity} platser kvar` : "Fullt, reservlista"}</Badge>
                        {ev.createdByMe && <Badge tone="lime">Skapat i demon</Badge>}
                      </div>
                      {active && ev.description && <p className="mt-3 text-sm">{ev.description}</p>}
                      {who && (
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          {mine ? (
                            <>
                              <span className="flex items-center gap-1.5 text-sm font-medium text-[var(--status-pass)]"><ShieldCheck size={15} aria-hidden /> {mine.status === "anmäld" ? `Anmäld${mine.participants > 1 ? ` (${mine.participants} deltagare)` : ""}` : "På reservlistan"}</span>
                              <button type="button" className={btn.secondary} onClick={() => toggle(ev)}>Avanmäl</button>
                            </>
                          ) : (
                            <button type="button" className={btn.primary} disabled={!access.ok} onClick={() => toggle(ev)}>
                              {left >= (who.kind === "initiative" ? (participants ?? groupSize) : 1) ? (who.kind === "initiative" ? "Anmäl gruppen" : "Anmäl mig") : "Ställ på reservlistan"}
                            </button>
                          )}
                          {!mine && <span className="text-xs text-muted-foreground">{access.reason}</span>}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {visible.length === 0 && <p className="text-sm text-muted-foreground">Inga evenemang matchar.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
