import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChipToggle, FieldLabel, ProfileCard, inputClass, primaryButton, secondaryButton } from "@/components/natverk/ui";
import { Avatar } from "@/components/natverk/Avatar";
import { AVATARS } from "@/lib/natverk/avatars";
import { EXAMPLE_PROFILE } from "@/lib/natverk/data";
import { useNatverk } from "@/lib/natverk/store";
import {
  BACKGROUND_TAGS,
  FIELDS,
  HELP_OPTIONS,
  LANGUAGES,
  SCHOOLS,
  type BackgroundTag,
  type Field,
  type Help,
  type MeetFormat,
  type Profile,
  type Role,
} from "@/lib/natverk/types";

export const Route = createFileRoute("/profil")({
  head: () => ({ meta: [{ title: "Min profil – Vägen in" }] }),
  component: ProfilePage,
});

type Draft = Omit<Profile, "id">;

const EMPTY_DRAFT: Draft = {
  role: "adept",
  age: 20,
  school: "HHS",
  program: "",
  field: "Finans",
  title: "",
  background: "",
  goals: "",
  experience: "",
  interests: [],
  help: [],
  tags: [],
  languages: ["Svenska"],
  city: "Stockholm",
  format: "Båda",
};

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function ProfilePage() {
  const { profile, saveProfile, hydrated } = useNatverk();
  const navigate = useNavigate();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [interestsText, setInterestsText] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && profile) {
      const { id: _id, ...rest } = profile;
      setDraft(rest);
      setInterestsText(rest.interests.join(", "));
    }
  }, [hydrated, profile]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const fillExample = () => {
    setDraft(EXAMPLE_PROFILE);
    setInterestsText(EXAMPLE_PROFILE.interests.join(", "));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const interests = interestsText.split(",").map((s) => s.trim()).filter(Boolean);
    if (!draft.program.trim() || !draft.goals.trim()) {
      setError("Fyll i åtminstone utbildning och mål, så blir förslagen bättre.");
      return;
    }
    if (draft.age < 15 || draft.age > 80) {
      setError("Ålder måste vara mellan 15 och 80.");
      return;
    }
    saveProfile({ ...draft, interests, title: draft.title.trim() || draft.program });
    navigate({ to: "/" });
  };

  const preview: Profile = {
    ...draft,
    id: "preview",
    interests: interestsText.split(",").map((s) => s.trim()).filter(Boolean),
    title: draft.title || (draft.program ? draft.program : "Din sysselsättning"),
    program: draft.program || "Utbildning",
    background: draft.background || "Din bakgrund",
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_400px]">
      <form onSubmit={submit} className="space-y-8" noValidate>
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold text-foreground">Min profil</h1>
          <p className="max-w-xl text-base text-muted-foreground">
            Berätta vem du är och vart du vill. Vi visar aldrig namn eller foto, bara din avatar, en anonym rad och det du fyller i.
          </p>
          <button type="button" onClick={fillExample} className="text-sm text-foreground underline underline-offset-4">
            Fyll i ett exempel
          </button>
        </header>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">Jag vill</legend>
          <div className="flex flex-wrap gap-2">
            {(["adept", "mentor"] as Role[]).map((r) => (
              <ChipToggle
                key={r}
                label={r === "adept" ? "Hitta en mentor" : "Bli mentor"}
                active={draft.role === r}
                onClick={() => set("role", r)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">Välj avatar</legend>
          <p className="text-sm text-muted-foreground">Visas i stället för foto. Inga ansikten, så inget avslöjar vem du är.</p>
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button
                key={a.id}
                type="button"
                aria-pressed={draft.avatar === a.id}
                aria-label={`Avatar ${a.label.toLowerCase()}`}
                onClick={() => set("avatar", a.id)}
                className={`rounded-full p-1 transition-shadow ${draft.avatar === a.id ? "ring-2 ring-primary" : "ring-1 ring-transparent hover:ring-border"}`}
              >
                <Avatar preset={a} size={44} />
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <FieldLabel id="age" label="Ålder">
            <input id="age" type="number" min={15} max={80} className={inputClass} value={draft.age} onChange={(e) => set("age", Number(e.target.value))} />
          </FieldLabel>
          <FieldLabel id="city" label="Stad">
            <input id="city" className={inputClass} value={draft.city} onChange={(e) => set("city", e.target.value)} />
          </FieldLabel>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FieldLabel id="school" label="Skola">
            <select id="school" className={inputClass} value={draft.school} onChange={(e) => set("school", e.target.value)}>
              {SCHOOLS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel id="program" label="Utbildning eller program">
            <input id="program" className={inputClass} placeholder="t.ex. Civilekonom" value={draft.program} onChange={(e) => set("program", e.target.value)} />
          </FieldLabel>
          <FieldLabel id="field" label={draft.role === "adept" ? "Område du siktar mot" : "Ditt område"}>
            <select id="field" className={inputClass} value={draft.field} onChange={(e) => set("field", e.target.value as Field)}>
              {FIELDS.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </FieldLabel>
          <FieldLabel id="title" label="Vad gör du nu?" hint="Skriv roll, inte arbetsgivare.">
            <input id="title" className={inputClass} placeholder="t.ex. Läser andra året" value={draft.title} onChange={(e) => set("title", e.target.value)} />
          </FieldLabel>
        </div>

        <FieldLabel id="background" label="Bakgrund">
          <textarea id="background" rows={3} className={inputClass} placeholder="Var kommer du ifrån, vad har format dig?" value={draft.background} onChange={(e) => set("background", e.target.value)} />
        </FieldLabel>
        <FieldLabel id="goals" label="Mål och ambitioner">
          <textarea id="goals" rows={3} className={inputClass} placeholder="Vart vill du om ett eller fem år?" value={draft.goals} onChange={(e) => set("goals", e.target.value)} />
        </FieldLabel>
        <FieldLabel id="experience" label="Erfarenhet" hint="Extrajobb, föreningar och projekt räknas.">
          <textarea id="experience" rows={2} className={inputClass} value={draft.experience} onChange={(e) => set("experience", e.target.value)} />
        </FieldLabel>
        <FieldLabel id="interests" label="Intressen" hint="Separera med kommatecken.">
          <input id="interests" className={inputClass} placeholder="t.ex. Fotboll, aktier, kod" value={interestsText} onChange={(e) => setInterestsText(e.target.value)} />
        </FieldLabel>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">{draft.role === "adept" ? "Jag vill ha hjälp med" : "Jag kan erbjuda"}</legend>
          <div className="flex flex-wrap gap-2">
            {HELP_OPTIONS.map((h) => (
              <ChipToggle key={h} label={h} active={draft.help.includes(h)} onClick={() => set("help", toggle<Help>(draft.help, h))} />
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">Känner du igen dig i något av det här? (frivilligt)</legend>
          <div className="flex flex-wrap gap-2">
            {BACKGROUND_TAGS.map((t) => (
              <ChipToggle key={t} label={t} active={draft.tags.includes(t)} onClick={() => set("tags", toggle<BackgroundTag>(draft.tags, t))} />
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">Språk</legend>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <ChipToggle key={l} label={l} active={draft.languages.includes(l)} onClick={() => set("languages", toggle<string>(draft.languages, l))} />
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-foreground">Hur vill du ses?</legend>
          <div className="flex flex-wrap gap-2">
            {(["Båda", "Digitalt", "På plats"] as MeetFormat[]).map((f) => (
              <ChipToggle key={f} label={f} active={draft.format === f} onClick={() => set("format", f)} />
            ))}
          </div>
        </fieldset>

        {draft.role === "mentor" && (
          <FieldLabel id="hours" label="Timmar per månad du kan ge">
            <input id="hours" type="number" min={1} max={20} className={`${inputClass} max-w-32`} value={draft.hoursPerMonth ?? 2} onChange={(e) => set("hoursPerMonth", Number(e.target.value))} />
          </FieldLabel>
        )}

        {error && (
          <p role="alert" className="text-base text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={primaryButton}>
            Spara och visa mina 8 förslag
          </button>
          <button type="button" className={secondaryButton} onClick={() => navigate({ to: "/event" })}>
            Till event
          </button>
        </div>
      </form>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 text-sm font-medium text-muted-foreground">Så här ser andra dig</p>
        <div className="rounded-2xl border border-border bg-card p-6">
          <ProfileCard profile={preview} compact />
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Namn, foto, kön och kontaktuppgifter finns inte i profilen och kan inte visas för någon.
        </p>
      </aside>
    </div>
  );
}
