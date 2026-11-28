import { useCallback, useState, type FormEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { EventMap } from "@/components/natverk/EventMap";
import { FieldLabel, inputClass, primaryButton, secondaryButton } from "@/components/natverk/ui";
import { canAttend, restrictionLabel, seatsLeft } from "@/lib/natverk/match";
import { useNatverk } from "@/lib/natverk/store";
import { SCHOOLS, type NetworkEvent, type Restriction } from "@/lib/natverk/types";

export const Route = createFileRoute("/event")({
  head: () => ({ meta: [{ title: "Event – F1RST Nätverk" }] }),
  component: EventsPage,
});

const WEEKDAYS = ["sön", "mån", "tis", "ons", "tor", "fre", "lör"];
const MONTHS = ["jan", "feb", "mars", "apr", "maj", "juni", "juli", "aug", "sep", "okt", "nov", "dec"];

function formatDate(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return `${date} ${time}`;
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[wd]} ${d} ${MONTHS[m - 1]} kl. ${time}`;
}

type RestrictionKind = Restriction["kind"];

function EventsPage() {
  const { events, profile, signups, toggleSignup, createEvent, hydrated } = useNatverk();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // formulär för nytt event
  const [title, setTitle] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("2026-12-15");
  const [time, setTime] = useState("17:00");
  const [place, setPlace] = useState("");
  const [capacity, setCapacity] = useState(20);
  const [kind, setKind] = useState<RestrictionKind>("alla");
  const [school, setSchool] = useState("HHS");
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(25);
  const [role, setRole] = useState<"adept" | "mentor">("adept");
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onPick = useCallback((lat: number, lng: number) => setPoint({ lat, lng }), []);

  const sorted = [...events].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const visible = onlyMine ? sorted.filter((e) => canAttend(e, profile).ok) : sorted;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !organizer.trim() || !place.trim()) return setError("Fyll i titel, arrangör och plats.");
    if (!point) return setError("Klicka på kartan för att välja var eventet är.");
    if (capacity < 1) return setError("Antal platser måste vara minst 1.");
    const restriction: Restriction =
      kind === "skola" ? { kind, school } : kind === "alder" ? { kind, min: minAge, max: maxAge } : kind === "roll" ? { kind, role } : { kind: "alla" };
    const created = createEvent({
      title: title.trim(),
      organizer: organizer.trim(),
      description: description.trim(),
      date,
      time,
      place: place.trim(),
      lat: point.lat,
      lng: point.lng,
      capacity,
      restriction,
    });
    setCreating(false);
    setActiveId(created.id);
    setNotice(`"${created.title}" är publicerat. Vem som helst kan nu se det och anmäla sig enligt dina villkor.`);
    setTitle("");
    setDescription("");
    setPlace("");
    setPoint(null);
    setError(null);
  };

  const signupFor = (ev: NetworkEvent) => {
    const status = toggleSignup(ev.id);
    setNotice(
      status === "anmäld"
        ? `Du är anmäld till "${ev.title}".`
        : status === "reserv"
          ? `"${ev.title}" är fullt. Du står på reservlistan.`
          : `Du är avanmäld från "${ev.title}".`,
    );
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold text-foreground">Nätverksevent</h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Fikor, studiebesök och mingel nära dig. Vem som helst kan skapa ett event och bestämma vem som får anmäla sig.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={creating ? secondaryButton : primaryButton} onClick={() => setCreating((c) => !c)}>
            {creating ? "Stäng formuläret" : "Skapa event"}
          </button>
        </div>
      </header>

      {notice && (
        <p role="status" className="rounded-lg border border-border bg-card px-4 py-3 text-base">
          {notice}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="space-y-3 lg:sticky lg:top-24 lg:self-start">
          <EventMap events={visible} activeId={activeId} onSelect={setActiveId} picking={creating} draft={creating ? point : null} onPick={onPick} />
          {creating && <p className="text-sm text-muted-foreground">Klicka på kartan för att placera ditt event.</p>}
        </div>

        <div className="space-y-4">
          {creating ? (
            <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-6" noValidate>
              <h2 className="text-xl font-semibold">Nytt event</h2>
              <FieldLabel id="ev-title" label="Titel">
                <input id="ev-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="t.ex. Fika med folk från tech" />
              </FieldLabel>
              <FieldLabel id="ev-org" label="Arrangör">
                <input id="ev-org" className={inputClass} value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="Förening, bolag eller ditt förnamn" />
              </FieldLabel>
              <FieldLabel id="ev-desc" label="Beskrivning">
                <textarea id="ev-desc" rows={3} className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} />
              </FieldLabel>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldLabel id="ev-date" label="Datum">
                  <input id="ev-date" type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
                </FieldLabel>
                <FieldLabel id="ev-time" label="Tid">
                  <input id="ev-time" type="time" className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
                </FieldLabel>
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                <FieldLabel id="ev-place" label="Plats">
                  <input id="ev-place" className={inputClass} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Adress eller lokal" />
                </FieldLabel>
                <FieldLabel id="ev-cap" label="Platser">
                  <input id="ev-cap" type="number" min={1} className={inputClass} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
                </FieldLabel>
              </div>
              <p className="text-sm text-muted-foreground">
                {point ? `Plats vald på kartan (${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}).` : "Ingen plats vald på kartan än."}
              </p>
              <FieldLabel id="ev-who" label="Vem får anmäla sig?">
                <select id="ev-who" className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as RestrictionKind)}>
                  <option value="alla">Alla</option>
                  <option value="skola">Bara studenter från en skola</option>
                  <option value="alder">Bara en viss ålder</option>
                  <option value="roll">Bara mentorer eller bara adepter</option>
                </select>
              </FieldLabel>
              {kind === "skola" && (
                <FieldLabel id="ev-school" label="Skola">
                  <select id="ev-school" className={inputClass} value={school} onChange={(e) => setSchool(e.target.value)}>
                    {SCHOOLS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </FieldLabel>
              )}
              {kind === "alder" && (
                <div className="grid grid-cols-2 gap-4">
                  <FieldLabel id="ev-min" label="Från ålder">
                    <input id="ev-min" type="number" className={inputClass} value={minAge} onChange={(e) => setMinAge(Number(e.target.value))} />
                  </FieldLabel>
                  <FieldLabel id="ev-max" label="Till ålder">
                    <input id="ev-max" type="number" className={inputClass} value={maxAge} onChange={(e) => setMaxAge(Number(e.target.value))} />
                  </FieldLabel>
                </div>
              )}
              {kind === "roll" && (
                <FieldLabel id="ev-role" label="Roll">
                  <select id="ev-role" className={inputClass} value={role} onChange={(e) => setRole(e.target.value as "adept" | "mentor")}>
                    <option value="adept">Bara adepter</option>
                    <option value="mentor">Bara mentorer</option>
                  </select>
                </FieldLabel>
              )}
              {error && (
                <p role="alert" className="text-base text-destructive">
                  {error}
                </p>
              )}
              <button type="submit" className={primaryButton}>
                Publicera event
              </button>
            </form>
          ) : (
            <>
              <label className="flex items-center gap-2 text-base">
                <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
                Visa bara event jag kan anmäla mig till
              </label>
              {!profile && hydrated && (
                <p className="text-sm text-muted-foreground">
                  <Link to="/profil" className="underline">Skapa en profil</Link> så ser du vilka event du kan gå på.
                </p>
              )}
              <ul className="space-y-3">
                {visible.map((ev) => {
                  const status = signups[ev.id];
                  const access = canAttend(ev, profile);
                  const left = seatsLeft(ev, status === "anmäld");
                  const active = ev.id === activeId;
                  return (
                    <li
                      key={ev.id}
                      className={`rounded-2xl border bg-card p-5 transition-colors ${active ? "border-primary" : "border-border"}`}
                    >
                      <button type="button" className="w-full text-left" onClick={() => setActiveId(ev.id)} aria-expanded={active}>
                        <p className="text-sm text-muted-foreground">{formatDate(ev.date, ev.time)}</p>
                        <h2 className="mt-0.5 text-lg font-semibold text-foreground">{ev.title}</h2>
                        <p className="text-sm text-muted-foreground">
                          {ev.organizer} · {ev.place}
                        </p>
                      </button>
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                        <span className="rounded-full border border-border px-2.5 py-0.5">{restrictionLabel(ev.restriction)}</span>
                        <span className="rounded-full border border-border px-2.5 py-0.5 tabular-nums">
                          {left > 0 ? `${left} av ${ev.capacity} platser kvar` : "Fullt – reservlista"}
                        </span>
                        {ev.createdByMe && <span className="rounded-full border border-border px-2.5 py-0.5">Skapat av dig</span>}
                      </div>
                      {active && ev.description && <p className="mt-3 text-base text-foreground">{ev.description}</p>}
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        {status ? (
                          <>
                            <span className="text-sm font-medium text-[var(--status-pass)]">
                              {status === "anmäld" ? "✓ Du är anmäld" : "Du står på reservlistan"}
                            </span>
                            <button type="button" className={secondaryButton} onClick={() => signupFor(ev)}>
                              Avanmäl
                            </button>
                          </>
                        ) : (
                          <button type="button" className={primaryButton} disabled={!access.ok} onClick={() => signupFor(ev)}>
                            {left > 0 ? "Anmäl mig" : "Ställ mig på reservlistan"}
                          </button>
                        )}
                        {!access.ok && !status && <span className="text-sm text-muted-foreground">{access.reason}</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {visible.length === 0 && <p className="text-base text-muted-foreground">Inga event matchar just nu.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
