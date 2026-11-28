import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { generateMentorshipProgramFn } from "@/lib/mentor-ai.functions";
import { useMentorStore } from "@/lib/mentor-store";

export const Route = createFileRoute("/program")({
  head: () => ({
    meta: [
      { title: "Personligt mentorskapsprogram – F1RST Mentor" },
      {
        name: "description",
        content: "AI-genererat personligt mentorskapsprogram med agenda, samtalsämnen, frågor och mål.",
      },
      { property: "og:title", content: "Personligt mentorskapsprogram – F1RST Mentor" },
      {
        property: "og:description",
        content: "AI-genererat personligt mentorskapsprogram med agenda, samtalsämnen, frågor och mål.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProgramPage,
});

const CARD_TONES = ["card-mint", "card-yellow", "card-lilac"] as const;

function ProgramPage() {
  const {
    matches,
    mentors,
    mentees,
    activeMatchId,
    setActiveMatchId,
    programByMatch,
    setProgramForMatch,
    feedback,
  } = useMentorStore();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeMatch = matches.find((m) => m.id === activeMatchId) ?? matches[0];
  const mentor = mentors.find((m) => m.id === activeMatch?.mentorId);
  const mentee = mentees.find((b) => b.id === activeMatch?.menteeId);
  const plans = activeMatch ? programByMatch[activeMatch.id] ?? [] : [];
  const latestFeedback = feedback.find((f) => f.matchId === activeMatch?.id);

  const handleGenerate = async () => {
    if (!activeMatch || !mentor || !mentee) return;
    setLoading(true);
    setError(null);
    try {
      const generated = await generateMentorshipProgramFn({
        data: {
          mentor,
          mentee,
          ...(latestFeedback?.nextMeetingWish ? { feedbackNote: latestFeedback.nextMeetingWish } : {}),
        },
      });
      setProgramForMatch(activeMatch.id, generated);
    } catch {
      setError("Kunde inte generera mentorskapsprogram just nu. Försök igen.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            Personligt mentorskapsprogram
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Varje par får en unik mötesstruktur anpassad efter era profiler och mål – inte en
            generell mall.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading || !activeMatch}
          className="rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Skapar program med AI..." : "Generera / uppdatera med AI"}
        </button>
      </section>

      <div className="space-y-1.5">
        <label htmlFor="program-match" className="block text-sm font-bold text-foreground">
          Välj matchat par
        </label>
        <select
          id="program-match"
          value={activeMatch?.id ?? ""}
          onChange={(e) => setActiveMatchId(e.target.value)}
          className="w-full max-w-lg rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
        >
          {matches.map((m) => {
            const mn = mentors.find((x) => x.id === m.mentorId);
            const mt = mentees.find((x) => x.id === m.menteeId);
            return (
              <option key={m.id} value={m.id}>
                {mn?.anonymousCode} + {mt?.anonymousCode} ({m.compatibilityScore}% match)
              </option>
            );
          })}
        </select>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-card p-4 text-sm font-bold text-destructive border border-destructive">
          {error}
        </p>
      )}

      {plans.length === 0 ? (
        <div className="card-blue rounded-2xl p-6 space-y-2">
          <h2 className="text-xl font-bold text-foreground">Inget program skapat för det här paret ännu</h2>
          <p className="text-base text-foreground">
            Klicka på <strong>Generera / uppdatera med AI</strong> för att skapa en personlig plan
            för Möte 1–3.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {plans.map((plan, idx) => (
            <article
              key={plan.meetingNumber}
              className={`${CARD_TONES[idx % CARD_TONES.length]} rounded-2xl p-6 sm:p-8 space-y-5`}
            >
              <div className="space-y-1">
                <p className="text-sm font-bold uppercase tracking-wider text-foreground/75">
                  Möte {plan.meetingNumber}
                </p>
                <h2 className="text-2xl font-bold text-foreground">{plan.title}</h2>
                <p className="text-base text-foreground">
                  <strong>Mål:</strong> {plan.goal}
                </p>
                <p className="text-sm text-foreground/85">
                  <strong>Tidsfördelning:</strong> {plan.timeBreakdown}
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-card p-4 border border-border space-y-2">
                  <h3 className="text-base font-bold text-foreground">Tydlig agenda</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-foreground">
                    {plan.agenda.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-card p-4 border border-border space-y-2">
                  <h3 className="text-base font-bold text-foreground">Personliga samtalsämnen</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-foreground">
                    {plan.personalTopics.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-card p-4 border border-border space-y-2">
                  <h3 className="text-base font-bold text-foreground">Konkreta diskussionsfrågor</h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-foreground">
                    {plan.discussionQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl bg-card p-4 border border-border space-y-2">
                  <h3 className="text-base font-bold text-foreground">
                    Alternativa ämnen & uppgifter inför nästa möte
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-foreground">
                    {plan.alternativeTopics.map((alt) => (
                      <li key={alt}>Alternativt: {alt}</li>
                    ))}
                    {plan.tasksForNextMeeting.map((task) => (
                      <li key={task}>
                        <strong>Uppgift:</strong> {task}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}