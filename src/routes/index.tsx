import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { generateAiMatchFn } from "@/lib/mentor-ai.functions";
import { useMentorStore } from "@/lib/mentor-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI-matchning – F1RST Mentor" },
      {
        name: "description",
        content: "Intelligent och anonym AI-matchning mellan mentorer och adepter i F1RST:s mentorskapsprogram.",
      },
      { property: "og:title", content: "AI-matchning – F1RST Mentor" },
      {
        property: "og:description",
        content: "Intelligent och anonym AI-matchning mellan mentorer och adepter i F1RST:s mentorskapsprogram.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MatchingPage,
});

const PASTEL_TONES = ["card-mint", "card-yellow", "card-blue", "card-lilac"] as const;

function MatchingPage() {
  const {
    mentors,
    mentees,
    matches,
    upsertMatch,
    acceptMatch,
    toggleRevealIdentities,
    setActiveMatchId,
  } = useMentorStore();

  const [selectedMentorId, setSelectedMentorId] = useState(mentors[0]?.id ?? "");
  const [selectedMenteeId, setSelectedMenteeId] = useState(mentees[0]?.id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRunAiMatch = async () => {
    const mentor = mentors.find((m) => m.id === selectedMentorId);
    const mentee = mentees.find((b) => b.id === selectedMenteeId);
    if (!mentor || !mentee) return;

    setLoading(true);
    setError(null);
    try {
      const result = await generateAiMatchFn({ data: { mentor, mentee } });
      upsertMatch({
        id: `MATCH-${mentor.id}-${mentee.id}`,
        mentorId: mentor.id,
        menteeId: mentee.id,
        compatibilityScore: result.compatibilityScore,
        whyTheyMatch: result.whyTheyMatch,
        sharedThemes: result.sharedThemes,
        status: "föreslagen",
        identitiesRevealed: false,
      });
    } catch {
      setError("Kunde inte köra AI-matchningen just nu. Försök igen om en stund.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <p className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Better matches. Meaningful meetings. Real opportunities.
        </p>
        <h1 className="text-3xl font-bold text-foreground sm:text-5xl">
          Anonym AI-matchning för F1RST
        </h1>
        <p className="max-w-3xl text-lg text-muted-foreground">
          Namn, bilder och irrelevanta personuppgifter döljs under matchningen. AI:n matchar på
          ambitioner, intressen, personlighet och behov – medan F1RST verifierar identiteten.
        </p>
      </section>

      <section className="card-blue rounded-2xl p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-foreground">Analysera nytt matchningspar med AI</h2>
          <p className="text-base text-foreground/85">
            Välj en anonym mentor och en anonym adept för att låta AI:n bedöma kompatibilitet och
            förklara varför de passar ihop.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="match-mentor" className="block text-sm font-bold text-foreground">
              Mentor (anonymiserad)
            </label>
            <select
              id="match-mentor"
              value={selectedMentorId}
              onChange={(e) => setSelectedMentorId(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            >
              {mentors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.anonymousCode} · {m.interests.slice(0, 3).join(", ")}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="match-mentee" className="block text-sm font-bold text-foreground">
              Adept (anonymiserad)
            </label>
            <select
              id="match-mentee"
              value={selectedMenteeId}
              onChange={(e) => setSelectedMenteeId(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            >
              {mentees.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.anonymousCode} ({b.age} år) · {b.interests.slice(0, 3).join(", ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleRunAiMatch}
            disabled={loading}
            className="rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Analyserar profiler..." : "Kör AI-matchning"}
          </button>
          <span className="text-sm font-bold text-foreground">
            Anonymitetsläge aktivt – inga namn skickas till matchningen
          </span>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-card p-3.5 text-sm font-bold text-destructive border border-destructive">
            {error}
          </p>
        )}
      </section>

      <section aria-labelledby="matchningar-rubrik" className="space-y-4">
        <h2 id="matchningar-rubrik" className="text-2xl font-bold text-foreground">
          Aktuella matchningar
        </h2>
        <div className="grid gap-5 lg:grid-cols-2">
          {matches.map((match, idx) => {
            const mentor = mentors.find((m) => m.id === match.mentorId);
            const mentee = mentees.find((b) => b.id === match.menteeId);
            if (!mentor || !mentee) return null;
            const tone = PASTEL_TONES[idx % PASTEL_TONES.length];

            return (
              <article key={match.id} className={`${tone} rounded-2xl p-6 space-y-4`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-foreground">
                      {match.identitiesRevealed ? mentor.realName : mentor.anonymousCode} +{" "}
                      {match.identitiesRevealed ? mentee.realName : mentee.anonymousCode}
                    </h3>
                    <p className="text-sm font-bold text-foreground/80">
                      Identitet verifierad av F1RST · Status:{" "}
                      {match.status === "accepterad"
                        ? "Accepterad"
                        : match.status === "ny_matchning_begärd"
                          ? "Ny matchning begärd"
                          : "Föreslagen"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-card px-3.5 py-1.5 text-base font-bold text-foreground border border-border">
                    {match.compatibilityScore}% match
                  </span>
                </div>

                <p className="rounded-xl bg-card/90 p-4 text-base text-foreground border border-border">
                  <strong>Varför ni passar ihop:</strong> {match.whyTheyMatch}
                </p>

                <div className="flex flex-wrap gap-2">
                  {match.sharedThemes.map((theme) => (
                    <span
                      key={theme}
                      className="rounded-lg bg-card px-3 py-1 text-sm font-bold text-foreground border border-border"
                    >
                      {theme}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  {match.status !== "accepterad" && (
                    <button
                      type="button"
                      onClick={() => acceptMatch(match.id)}
                      className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground"
                    >
                      Godkänn matchning
                    </button>
                  )}
                  {match.status === "accepterad" && (
                    <button
                      type="button"
                      onClick={() => toggleRevealIdentities(match.id)}
                      className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground hover:bg-secondary"
                    >
                      {match.identitiesRevealed ? "Dölj namn igen" : "Visa verifierade namn"}
                    </button>
                  )}
                  <Link
                    to="/program"
                    onClick={() => setActiveMatchId(match.id)}
                    className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold text-foreground hover:bg-secondary"
                  >
                    Öppna mentorskapsprogram
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
