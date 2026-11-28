import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { AvatarStudio } from "@/components/bridge/AvatarStudio";
import { BridgeAvatar } from "@/components/bridge/BridgeAvatar";
import { Badge, Panel, PageHeader, btn, input } from "@/components/bridge/ui";
import { useBridge } from "@/lib/bridge/store";
import { ACCESS_NEEDS, COMM_STYLES, HELP_TAGS, type AccessNeed, type CommStyle, type MeetFormat, type Person } from "@/lib/bridge/types";

export const Route = createFileRoute("/profil")({
  head: () => ({ meta: [{ title: "Min profil – Meant2B" }] }),
  component: ProfilePage,
});

const STEPS = ["Om dig", "Utbildning och erfarenhet", "Ambitioner", "Intressen och stil", "Praktiskt", "Avatar Studio", "Sammanfattning"];
const DAYS = [["mon", "Mån"], ["tue", "Tis"], ["wed", "Ons"], ["thu", "Tor"], ["fri", "Fre"], ["sat", "Lör"], ["sun", "Sön"]] as const;

function Chips<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={`rounded-md border px-2.5 py-1 text-sm transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"}`}>
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold">{label}</span>
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      {children}
    </label>
  );
}

function ProfilePage() {
  const b = useBridge();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const role = b.role === "mentor" ? "mentor" : "adept";
  const id = role === "mentor" ? b.mentorId : b.adeptId;
  const me = b.person(id) as Person | undefined;
  const [d, setD] = useState<Person | null>(null);
  const [consent, setConsent] = useState({ interests: true, communication: true });
  const [list, setList] = useState({ interests: "", learn: "" });

  useEffect(() => {
    if (me) {
      setD(me);
      setList({ interests: me.interests.join(", "), learn: me.learn.join(", ") });
    }
  }, [b.hydrated, id]);

  if (!b.hydrated || !d || !me) return null;
  if (b.role === "initiativ" || b.role === "admin") return <p className="text-muted-foreground">Profiler finns för adepter och mentorer. Byt roll i menyn.</p>;

  const set = <K extends keyof Person>(k: K, v: Person[K]) => setD((x) => (x ? { ...x, [k]: v } : x));
  const slot = d.availability[0] ?? { days: [], start: 17, end: 20 };
  const save = () => {
    const patch: Partial<Person> = {
      ...d,
      interests: consent.interests ? list.interests.split(",").map((s) => s.trim()).filter(Boolean) : [],
      learn: list.learn.split(",").map((s) => s.trim()).filter(Boolean),
      commStyle: consent.communication ? d.commStyle : [],
    };
    b.update((s) => ({ ...s, profiles: { ...s.profiles, [id]: patch } }));
    navigate({ to: "/matchning" });
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={role === "adept" ? "Profil · adept" : "Profil · mentor"} title="Bygg din profil">
        Några frågor i taget. Du väljer själv vad som får användas i matchningen. Namn, avatar och ålder används aldrig i matchningspoängen.
      </PageHeader>

      <ol className="flex flex-wrap gap-1.5" aria-label="Steg">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${i === step ? "bg-primary text-primary-foreground" : i < step ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"}`}>
              {i < step ? <Check size={12} aria-hidden /> : <span className="tabular-nums">{i + 1}</span>} {s}
            </button>
          </li>
        ))}
      </ol>
      <div className="h-1 rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>

      <Panel>
        <div className="max-w-2xl space-y-5">
          {step === 0 && (
            <>
              <Field label={role === "adept" ? "Hur skulle du beskriva dig själv?" : "Hur skulle du beskriva dig själv utanför arbetslivet?"}>
                <textarea className={input} rows={3} value={d.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
              <Field label="Ålder" hint="Används bara för säkerhetsregler, aldrig i matchningen.">
                <input type="number" min={13} max={80} className={`${input} w-28`} value={d.age} onChange={(e) => set("age", Number(e.target.value))} />
              </Field>
            </>
          )}
          {step === 1 && (
            <>
              <Field label="Utbildning"><input className={input} value={d.education} onChange={(e) => set("education", e.target.value)} /></Field>
              <Field label={role === "adept" ? "Tidigare erfarenheter" : "Arbetslivserfarenhet"} hint="Extrajobb, föreningar och projekt räknas.">
                <textarea className={input} rows={3} value={d.experience} onChange={(e) => set("experience", e.target.value)} />
              </Field>
              {role === "mentor" && (
                <>
                  <Field label="Nuvarande roll" hint="Skriv roll, inte arbetsgivare."><input className={input} value={d.currentRole ?? ""} onChange={(e) => set("currentRole", e.target.value)} /></Field>
                  <Field label="Vilka erfarenheter har format din karriär?"><textarea className={input} rows={2} value={d.journey ?? ""} onChange={(e) => set("journey", e.target.value)} /></Field>
                </>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <Field label={role === "adept" ? "Vad skulle du vilja uppnå de kommande fem åren?" : "Hur vill du bidra till nästa generations utveckling?"}>
                <textarea className={input} rows={3} value={d.ambitions} onChange={(e) => set("ambitions", e.target.value)} />
              </Field>
              <Field label={role === "adept" ? "Karriärmål" : "Dina egna framtida ambitioner"}><input className={input} value={d.careerGoals} onChange={(e) => set("careerGoals", e.target.value)} /></Field>
              {role === "adept" && (
                <Field label="Vad hoppas du få ut av mentorskapet?"><input className={input} value={d.hopes ?? ""} onChange={(e) => set("hopes", e.target.value)} /></Field>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <Field label="Vad tycker du om att göra på fritiden?" hint="Separera med kommatecken."><input className={input} value={list.interests} onChange={(e) => setList({ ...list, interests: e.target.value })} /></Field>
              <Field label={role === "adept" ? "Vad vill du lära dig?" : "Dina kompetenser"} hint="Separera med kommatecken."><input className={input} value={list.learn} onChange={(e) => setList({ ...list, learn: e.target.value })} /></Field>
              <div className="space-y-1.5"><p className="text-sm font-semibold">{role === "adept" ? "Vad vill du att din mentor hjälper dig med?" : "Vad kan du hjälpa andra med?"}</p><Chips options={HELP_TAGS} value={d.help as (typeof HELP_TAGS)[number][]} onChange={(v) => set("help", v)} /></div>
              <div className="space-y-1.5"><p className="text-sm font-semibold">Föredragen kommunikationsstil</p><Chips<CommStyle> options={COMM_STYLES} value={d.commStyle} onChange={(v) => set("commStyle", v)} /></div>
              {role === "adept" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Styrkor"><input className={input} value={d.strengths ?? ""} onChange={(e) => set("strengths", e.target.value)} /></Field>
                  <Field label="Utvecklingsområden"><input className={input} value={d.devAreas ?? ""} onChange={(e) => set("devAreas", e.target.value)} /></Field>
                </div>
              )}
            </>
          )}
          {step === 4 && (
            <>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">Tillgängliga dagar och tider</p>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map(([k, l]) => {
                    const on = slot.days.includes(k);
                    return (
                      <button key={k} type="button" aria-pressed={on} onClick={() => set("availability", [{ ...slot, days: on ? slot.days.filter((x) => x !== k) : [...slot.days, k] }, ...d.availability.slice(1)])}
                        className={`rounded-md border px-2.5 py-1 text-sm ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}>{l}</button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <input type="number" min={6} max={22} aria-label="Från klockan" className={`${input} w-20 py-1.5`} value={slot.start} onChange={(e) => set("availability", [{ ...slot, start: Number(e.target.value) }, ...d.availability.slice(1)])} />
                  –
                  <input type="number" min={7} max={23} aria-label="Till klockan" className={`${input} w-20 py-1.5`} value={slot.end} onChange={(e) => set("availability", [{ ...slot, end: Number(e.target.value) }, ...d.availability.slice(1)])} />
                  <span className="text-muted-foreground">{d.availability.length > 1 ? `+ ${d.availability.length - 1} fler tider` : ""}</span>
                </div>
              </div>
              <div className="space-y-1.5"><p className="text-sm font-semibold">Mötesformat</p><Chips<MeetFormat> options={["båda", "digitalt", "på plats"]} value={[d.format]} onChange={(v) => set("format", (v.at(-1) ?? "båda") as MeetFormat)} /></div>
              <div className="space-y-1.5"><p className="text-sm font-semibold">Praktiska behov</p><p className="text-xs text-muted-foreground">Används för att hitta möten som fungerar, aldrig för att sänka din poäng.</p><Chips<AccessNeed> options={ACCESS_NEEDS} value={d.access} onChange={(v) => set("access", v)} /></div>
              {role === "adept" && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.needsPaidJob} onChange={(e) => set("needsPaidJob", e.target.checked)} /> Jag behöver hitta ett betalt jobb eller extrajobb inom kort</label>}
              {role === "mentor" && <Field label="Max antal timmar du erbjuder i programmet"><input type="number" min={1} max={40} className={`${input} w-28`} value={d.maxHours ?? 5} onChange={(e) => set("maxHours", Number(e.target.value))} /></Field>}
            </>
          )}
          {step === 5 && <AvatarStudio initial={d.avatar} onSave={(c) => { set("avatar", c); b.update((s) => ({ ...s, avatars: { ...s.avatars, [id]: c } })); }} />}
          {step === 6 && (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <BridgeAvatar config={d.avatar} size={64} />
                <div>
                  <p className="font-[Manrope] text-xl font-bold">{d.name}</p>
                  <p className="text-sm text-muted-foreground">{d.education}</p>
                </div>
              </div>
              <dl className="grid gap-4 sm:grid-cols-2 text-sm">
                <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Ambitioner</dt><dd>{d.ambitions}</dd></div>
                <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Kompetenser och lärande</dt><dd>{list.learn}</dd></div>
                <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Intressen</dt><dd>{list.interests}</dd></div>
                <div><dt className="text-xs font-semibold uppercase text-muted-foreground">Tillgänglighet</dt><dd>{d.format} · {slot.days.length} dagar {slot.start}–{slot.end}</dd></div>
              </dl>
              <fieldset className="space-y-2 rounded-lg border border-border p-4">
                <legend className="px-1 text-sm font-semibold">Får användas i matchningen</legend>
                <p className="flex items-center gap-2 text-sm"><Badge tone="green">Alltid</Badge> Ambitioner, erfarenhet och behov (krävs för att matcha)</p>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={consent.interests} onChange={(e) => setConsent({ ...consent, interests: e.target.checked })} /> Fritidsintressen</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={consent.communication} onChange={(e) => setConsent({ ...consent, communication: e.target.checked })} /> Kommunikationsstil</label>
                <p className="flex items-center gap-2 text-sm"><Badge>Aldrig</Badge> Namn, avatar, ålder och kön</p>
              </fieldset>
              <button type="button" className={btn.primary} onClick={save}>Bekräfta och visa min matchning</button>
            </div>
          )}
        </div>
      </Panel>
      <div className="flex justify-between">
        <button type="button" className={btn.secondary} disabled={step === 0} onClick={() => setStep((s) => s - 1)}>Tillbaka</button>
        {step < STEPS.length - 1 && <button type="button" className={btn.primary} onClick={() => setStep((s) => s + 1)}>Nästa</button>}
      </div>
    </div>
  );
}
