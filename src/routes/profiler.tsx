import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { MeetingFormat, ProfileRole } from "@/lib/mentor-types";
import { useMentorStore } from "@/lib/mentor-store";

export const Route = createFileRoute("/profiler")({
  head: () => ({
    meta: [
      { title: "Profiler – F1RST Mentor" },
      {
        name: "description",
        content: "Skapa detaljerade mentor- och adeptprofiler för anonym AI-matchning.",
      },
      { property: "og:title", content: "Profiler – F1RST Mentor" },
      {
        property: "og:description",
        content: "Skapa detaljerade mentor- och adeptprofiler för anonym AI-matchning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilesPage,
});

function ProfilesPage() {
  const { addMentor, addMentee } = useMentorStore();
  const [role, setRole] = useState<ProfileRole>("adept");
  const [realName, setRealName] = useState("");
  const [age, setAge] = useState("19");
  const [personality, setPersonality] = useState("");
  const [educationAndExperience, setEducationAndExperience] = useState("");
  const [ambitionsAndCareer, setAmbitionsAndCareer] = useState("");
  const [interests, setInterests] = useState("");
  const [strengths, setStrengths] = useState("");
  const [developmentAreas, setDevelopmentAreas] = useState("");
  const [mentorshipGoal, setMentorshipGoal] = useState("");
  const [availability, setAvailability] = useState("");
  const [format, setFormat] = useState<MeetingFormat>("Flexibelt");
  const [paidFocus, setPaidFocus] = useState(true);
  const [accessibilityNote, setAccessibilityNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(null);

    if (!realName.trim() || !personality.trim() || !educationAndExperience.trim() || !mentorshipGoal.trim()) {
      setError("Fyll i namn (döljs i matchning), personlighet, utbildning/erfarenhet och mål.");
      return;
    }

    const interestList = interests
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (role === "mentor") {
      const created = addMentor({
        realName: realName.trim(),
        personality: personality.trim(),
        educationAndExperience: educationAndExperience.trim(),
        ambitionsAndCareer: ambitionsAndCareer.trim() || "Stötta unga in i arbetslivet",
        interests: interestList.length > 0 ? interestList : ["Ledarskap"],
        strengths: strengths.trim() || "Vägledning och nätverk",
        developmentAreas: developmentAreas.trim() || "Nya perspektiv",
        mentorshipGoal: mentorshipGoal.trim(),
        availability: availability.trim() || "Kvällar efter 17",
        hoursPerMonth: 3,
        format,
        offersPaidOpportunities: paidFocus,
        accessibilityReady: true,
      });
      setSaved(`Mentorprofil sparad som ${created.anonymousCode}. Namnet döljs under matchningen.`);
    } else {
      const parsedAge = Number(age);
      if (!Number.isFinite(parsedAge) || parsedAge < 13 || parsedAge > 30) {
        setError("Ange en giltig ålder mellan 13 och 30 år.");
        return;
      }
      const created = addMentee({
        realName: realName.trim(),
        age: parsedAge,
        personality: personality.trim(),
        educationAndExperience: educationAndExperience.trim(),
        ambitionsAndCareer: ambitionsAndCareer.trim() || "Utforska karriärvägar",
        interests: interestList.length > 0 ? interestList : ["Karriär"],
        strengths: strengths.trim() || "Nyfiken och driven",
        developmentAreas: developmentAreas.trim() || "Nätverk och intervjuträning",
        mentorshipGoal: mentorshipGoal.trim(),
        availability: availability.trim() || "Eftermiddagar och kvällar",
        format,
        needsPaidWorkNow: paidFocus,
        accessibilityNote: accessibilityNote.trim(),
      });
      setSaved(`Adeptprofil sparad som ${created.anonymousCode}. Namnet döljs under matchningen.`);
    }

    setRealName("");
    setPersonality("");
    setEducationAndExperience("");
    setAmbitionsAndCareer("");
    setInterests("");
    setStrengths("");
    setDevelopmentAreas("");
    setMentorshipGoal("");
    setAvailability("");
    setAccessibilityNote("");
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">Skapa detaljerad profil</h1>
        <p className="text-lg text-muted-foreground">
          Ju tydligare profil, desto bättre AI-matchning och mer personligt mentorskapsprogram.
          Ditt namn verifieras av F1RST men döljs under hela matchningsprocessen.
        </p>
      </section>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => setRole("adept")}
          className={`rounded-xl px-5 py-2.5 text-base font-bold ${
            role === "adept" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
          }`}
        >
          Jag är adept
        </button>
        <button
          type="button"
          onClick={() => setRole("mentor")}
          className={`rounded-xl px-5 py-2.5 text-base font-bold ${
            role === "mentor" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"
          }`}
        >
          Jag är mentor
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="card-mint rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="prof-name" className="block text-sm font-bold text-foreground">
              Namn (endast för F1RST-verifiering, döljs i matchning)
            </label>
            <input
              id="prof-name"
              type="text"
              value={realName}
              onChange={(e) => setRealName(e.target.value)}
              placeholder="För- och efternamn"
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
          {role === "adept" && (
            <div className="space-y-1.5">
              <label htmlFor="prof-age" className="block text-sm font-bold text-foreground">
                Ålder (under 18 tillämpar extra säkerhetsregler)
              </label>
              <input
                id="prof-age"
                type="number"
                min={13}
                max={30}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prof-pers" className="block text-sm font-bold text-foreground">
            Om dig själv och din personlighet
          </label>
          <textarea
            id="prof-pers"
            rows={2}
            value={personality}
            onChange={(e) => setPersonality(e.target.value)}
            placeholder="Hur är du i ett samtal? Vad får dig att trivas?"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prof-edu" className="block text-sm font-bold text-foreground">
            Utbildning och tidigare erfarenheter
          </label>
          <input
            id="prof-edu"
            type="text"
            value={educationAndExperience}
            onChange={(e) => setEducationAndExperience(e.target.value)}
            placeholder="Studier, extrajobb, roller eller projekt"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prof-amb" className="block text-sm font-bold text-foreground">
            Framtida ambitioner och karriärmål
          </label>
          <input
            id="prof-amb"
            type="text"
            value={ambitionsAndCareer}
            onChange={(e) => setAmbitionsAndCareer(e.target.value)}
            placeholder="Till exempel: AI, entreprenörskap, consulting eller första extrajobbet"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="prof-int" className="block text-sm font-bold text-foreground">
              Privata intressen och fritid (kommaseparerat)
            </label>
            <input
              id="prof-int"
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="AI, löpning, poddar, matlagning"
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="prof-goal" className="block text-sm font-bold text-foreground">
              Vad vill du få ut av mentorskapet?
            </label>
            <input
              id="prof-goal"
              type="text"
              value={mentorshipGoal}
              onChange={(e) => setMentorshipGoal(e.target.value)}
              placeholder="Konkret vägledning, nätverk, betald praktik"
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="prof-str" className="block text-sm font-bold text-foreground">
              Styrkor
            </label>
            <input
              id="prof-str"
              type="text"
              value={strengths}
              onChange={(e) => setStrengths(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="prof-dev" className="block text-sm font-bold text-foreground">
              Utvecklingsområden
            </label>
            <input
              id="prof-dev"
              type="text"
              value={developmentAreas}
              onChange={(e) => setDevelopmentAreas(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="prof-avail" className="block text-sm font-bold text-foreground">
              Tillgänglighet
            </label>
            <input
              id="prof-avail"
              type="text"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              placeholder="Tisdagar och torsdagar efter 17"
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="prof-fmt" className="block text-sm font-bold text-foreground">
              Önskat mötesformat
            </label>
            <select
              id="prof-fmt"
              value={format}
              onChange={(e) => setFormat(e.target.value as MeetingFormat)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            >
              <option value="Flexibelt">Flexibelt (på plats eller digitalt)</option>
              <option value="På plats">På plats</option>
              <option value="Digitalt">Digitalt</option>
            </select>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3.5 border border-border text-base text-foreground">
          <input
            type="checkbox"
            checked={paidFocus}
            onChange={(e) => setPaidFocus(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
          <span>
            {role === "adept"
              ? "Jag behöver tjäna pengar direkt (prioritera betalda praktikplatser och extrajobb)"
              : "Jag kan hjälpa till med tips om betalda praktikplatser, extrajobb eller rekrytering"}
          </span>
        </label>

        {role === "adept" && (
          <div className="space-y-1.5">
            <label htmlFor="prof-acc" className="block text-sm font-bold text-foreground">
              Önskemål om tillgänglighetsanpassning (valfritt)
            </label>
            <input
              id="prof-acc"
              type="text"
              value={accessibilityNote}
              onChange={(e) => setAccessibilityNote(e.target.value)}
              placeholder="Till exempel: digitalt med textning eller skriftlig agenda i förväg"
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-card p-3.5 text-sm font-bold text-destructive border border-destructive">
            {error}
          </p>
        )}
        {saved && (
          <p aria-live="polite" className="rounded-xl bg-card p-3.5 text-sm font-bold text-foreground border border-border">
            {saved}
          </p>
        )}

        <button
          type="submit"
          className="rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground hover:opacity-90"
        >
          Spara anonym profil
        </button>
      </form>
    </div>
  );
}