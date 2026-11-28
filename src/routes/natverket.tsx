import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Accessibility, Briefcase, Building2, Code2, FileText, GraduationCap, Mic, Monitor, Users } from "lucide-react";
import * as core from "@/engine/core";
import { Badge, Panel, PageHeader, btn, input } from "@/components/bridge/ui";
import { useBridge } from "@/lib/bridge/store";

export const Route = createFileRoute("/natverket")({
  head: () => ({ meta: [{ title: "Nätverket – Meant2B" }] }),
  component: NetworkPage,
});

const ICON: Record<core.Category, typeof Users> = {
  intervju: Mic,
  cv: FileText,
  studiebesok: Building2,
  jobbskuggning: Briefcase,
  kod: Code2,
  mentorskap: Users,
  utbildning: GraduationCap,
};

function timeBucket(e: core.Employee): string {
  const s = e.sessions[0];
  if (!s) return "Okänd";
  if (s.flexible && s.modes.includes("digital") && s.end - s.start > 6) return "Flexibel";
  if (s.days.every((d) => d === "sat" || d === "sun")) return "Helg";
  return s.start >= 17 ? "Vardag kväll" : "Vardag dagtid";
}

function NetworkPage() {
  const b = useBridge();
  const { data, result } = b.official;
  const [cat, setCat] = useState("alla");
  const [industry, setIndustry] = useState("alla");
  const [when, setWhen] = useState("alla");
  const [format, setFormat] = useState("alla");
  const [access, setAccess] = useState("alla");
  const [selected, setSelected] = useState<string | null>(null);
  const [participants, setParticipants] = useState(4);
  const [fmt, setFmt] = useState<"grupp" | "individuellt">("grupp");
  const [verdict, setVerdict] = useState<{ ok: boolean; text: string[]; alt: string | null } | null>(null);

  const augmented = useMemo<core.AllocationResult>(
    () => ({
      ...result,
      bookings: [
        ...result.bookings,
        ...b.networkBookings.map((n) => ({ id: n.id, employeeId: n.employeeId, initiativeId: n.initiativeId, hours: n.hours, sessions: [], category: "studiebesok" as const, modes: [], timeLabel: "", safetyNotes: [], warnings: [] })),
      ],
    }),
    [result, b.networkBookings],
  );

  const employees = data.employees.filter((e) => !e.cancelled);
  const industries = [...new Set(employees.map((e) => e.company))];
  const list = employees.filter((e) => {
    if (cat !== "alla" && !e.categories.includes(cat as core.Category)) return false;
    if (industry !== "alla" && e.company !== industry) return false;
    if (when !== "alla" && timeBucket(e) !== when) return false;
    const modes = new Set(e.sessions.flatMap((s) => s.modes));
    if (format === "digitalt" && !modes.has("digital")) return false;
    if (format === "på plats" && !modes.has("onsite")) return false;
    if (access === "digitalt" && !modes.has("digital")) return false;
    if (access === "liten grupp" && (e.groupMax === null || e.groupMax > 6)) return false;
    return true;
  });

  const book = (e: FormEvent, empId: string) => {
    e.preventDefault();
    const iniId = b.initiativeId;
    const v = core.validateBooking(data, augmented, { employeeId: empId, initiativeId: iniId, hours: 1, participants, format: fmt });
    if (v.ok) {
      b.update((s) => ({ ...s, networkBookings: [...s.networkBookings, { id: `nb-${Date.now()}`, employeeId: empId, initiativeId: iniId, hours: 1, participants, by: iniId }] }));
      b.notify(empId, `${iniId} har bokat 1 h (${participants} deltagare, ${fmt}).`);
      b.notify(iniId, `Bokning bekräftad med ${empId}: 1 h, ${participants} deltagare.`);
      setVerdict({ ok: true, text: [`Bokningen är bekräftad: ${empId} → ${iniId}, 1 h, ${participants} deltagare, ${fmt}.`], alt: null });
    } else {
      setVerdict({ ok: false, text: v.reasons, alt: v.alternative });
    }
  };

  const filters: [string, string, (v: string) => void, [string, string][]][] = [
    ["Aktivitet", cat, setCat, [["alla", "Alla aktiviteter"], ...Object.entries(core.CATEGORY_LABEL)]],
    ["Bransch", industry, setIndustry, [["alla", "Alla branscher"], ...industries.map((i) => [i, i] as [string, string])]],
    ["Tillgänglighet", when, setWhen, [["alla", "Alla tider"], ["Vardag dagtid", "Vardag dagtid"], ["Vardag kväll", "Vardag kväll"], ["Helg", "Helg"], ["Flexibel", "Flexibel"]]],
    ["Mötesformat", format, setFormat, [["alla", "Alla format"], ["på plats", "På plats"], ["digitalt", "Digitalt"]]],
    ["Tillgänglighetsbehov", access, setAccess, [["alla", "Inga särskilda"], ["digitalt", "Kan ske digitalt"], ["liten grupp", "Liten grupp (max 6)"]]],
  ];

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Nätverket · N1 och N2" title="Korta möjligheter att bygga nätverk">
        Studiebesök, intervjuträning, cv-granskning, branschsamtal och mentorskap från medarbetare som erbjuder sin tid. Alla bokningar kontrolleras av
        samma regelmotor som fördelningen. {b.role === "initiativ" ? `Du bokar som ${b.initiativeId}.` : "Initiativ bokar åt unga under 18."}
      </PageHeader>

      <div className="flex flex-wrap gap-3 rounded-xl border border-border bg-card p-4">
        {filters.map(([label, value, setter, options]) => (
          <label key={label} className="space-y-1">
            <span className="block text-xs font-medium text-muted-foreground">{label}</span>
            <select className="rounded-md border border-input bg-card px-2.5 py-1.5 text-sm" value={value} onChange={(e) => setter(e.target.value)}>
              {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((e) => {
          const Icon = ICON[e.categories[0] ?? "mentorskap"];
          const free = core.freeHours(e, augmented);
          const modes = new Set(e.sessions.flatMap((s) => s.modes));
          return (
            <article key={e.id} className={`rounded-xl border bg-card p-5 ${selected === e.id ? "border-primary" : "border-border"}`}>
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><Icon size={20} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">{e.id} · {e.role}, {e.company.toLowerCase()}</p>
                  <h2 className="text-lg">{e.offerText}</h2>
                  <p className="text-sm text-muted-foreground">{e.whenText}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone={free > 0 ? "green" : "neutral"}>{free} av {e.hours} h lediga</Badge>
                    {modes.has("digital") && <Badge><Monitor size={11} aria-hidden /> Digitalt</Badge>}
                    {e.groupMax !== null && <Badge><Accessibility size={11} aria-hidden /> Max {e.groupMax} per tillfälle</Badge>}
                  </div>
                </div>
              </div>
              {b.role === "initiativ" && (
                selected === e.id ? (
                  <form className="mt-4 space-y-3 border-t border-border pt-4" onSubmit={(ev) => book(ev, e.id)}>
                    <div className="flex flex-wrap gap-3">
                      <label className="space-y-1 text-sm">
                        <span className="block text-xs text-muted-foreground">Deltagare</span>
                        <input type="number" min={1} max={20} className={`${input} w-24 py-1.5`} value={participants} onChange={(x) => setParticipants(Number(x.target.value))} />
                      </label>
                      <label className="space-y-1 text-sm">
                        <span className="block text-xs text-muted-foreground">Format</span>
                        <select className="rounded-md border border-input bg-card px-2.5 py-1.5" value={fmt} onChange={(x) => setFmt(x.target.value as "grupp" | "individuellt")}>
                          <option value="grupp">Grupp med ledare</option>
                          <option value="individuellt">Individuellt</option>
                        </select>
                      </label>
                    </div>
                    <button type="submit" className={btn.primary}>Kontrollera och boka 1 h</button>
                    {verdict && (
                      <div className={`rounded-lg px-3 py-2 text-sm ${verdict.ok ? "bg-[var(--status-pass-bg)]" : "bg-[var(--status-fail-bg)]"}`} role="status">
                        <ul className="list-disc space-y-0.5 pl-5">{verdict.text.map((t) => <li key={t}>{t}</li>)}</ul>
                        {verdict.alt && <p className="mt-1 font-medium">Säkert alternativ: {verdict.alt}</p>}
                      </div>
                    )}
                  </form>
                ) : (
                  <button type="button" className={`${btn.secondary} mt-4`} onClick={() => { setSelected(e.id); setVerdict(null); }}>Boka för {b.initiativeId}</button>
                )
              )}
            </article>
          );
        })}
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">Inga aktiviteter matchar filtren.</p>}

      <Panel title="Mentorer som erbjuder längre mentorskap">
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {b.mentors.map((m) => (
            <li key={m.id} className="rounded-lg border border-border px-3 py-2.5 text-sm">
              <p className="font-semibold">{m.anonId} · {m.industry}</p>
              <p className="text-muted-foreground">{(m.activities ?? []).join(", ")} · {m.maxHours} h</p>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
