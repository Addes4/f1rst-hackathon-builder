import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { ProfileRole } from "@/lib/mentor-types";
import { useMentorStore } from "@/lib/mentor-store";

export const Route = createFileRoute("/feedback")({
  head: () => ({
    meta: [
      { title: "Feedback & förbättring – F1RST Mentor" },
      {
        name: "description",
        content: "Utvärdera mötet, förbättra kommande möten med AI och begär ny matchning diskret vid behov.",
      },
      { property: "og:title", content: "Feedback & förbättring – F1RST Mentor" },
      {
        property: "og:description",
        content: "Utvärdera mötet, förbättra kommande möten med AI och begär ny matchning diskret vid behov.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FeedbackPage,
});

function FeedbackPage() {
  const { matches, activeMatchId, feedback, addFeedback, requestRematch } = useMentorStore();
  const activeMatch = matches.find((m) => m.id === activeMatchId) ?? matches[0];

  const [submittedBy, setSubmittedBy] = useState<ProfileRole>("adept");
  const [meetingNumber, setMeetingNumber] = useState("1");
  const [meetingRating, setMeetingRating] = useState("5");
  const [relevanceRating, setRelevanceRating] = useState("5");
  const [matchFeeling, setMatchFeeling] = useState("5");
  const [helpsReachGoals, setHelpsReachGoals] = useState(true);
  const [nextMeetingWish, setNextMeetingWish] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [rematchNotice, setRematchNotice] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeMatch) return;
    addFeedback({
      matchId: activeMatch.id,
      meetingNumber: Number(meetingNumber),
      submittedBy,
      meetingRating: Number(meetingRating),
      relevanceRating: Number(relevanceRating),
      matchFeeling: Number(matchFeeling),
      helpsReachGoals,
      nextMeetingWish: nextMeetingWish.trim() || "Fortsätta på handlingsplanen",
    });
    setSavedNotice("Tack! Din feedback har sparats och används av AI:n när ni uppdaterar kommande möten.");
    setNextMeetingWish("");
  };

  const handleRematch = () => {
    if (!activeMatch) return;
    requestRematch(activeMatch.id);
    setRematchNotice("Din diskreta begäran om ny matchning har skickats till F1RST utan att meddela den andra parten direkt.");
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
          Feedback och kontinuerlig förbättring
        </h1>
        <p className="text-lg text-muted-foreground">
          Efter varje möte utvärderar ni hur det gick. AI:n använder svaren för att göra nästa möte
          ännu mer relevant.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="card-mint rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="fb-role" className="block text-sm font-bold text-foreground">
              Jag lämnar feedback som
            </label>
            <select
              id="fb-role"
              value={submittedBy}
              onChange={(e) => setSubmittedBy(e.target.value as ProfileRole)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            >
              <option value="adept">Adept</option>
              <option value="mentor">Mentor</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="fb-meet" className="block text-sm font-bold text-foreground">
              Vilket möte?
            </label>
            <select
              id="fb-meet"
              value={meetingNumber}
              onChange={(e) => setMeetingNumber(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            >
              <option value="1">Möte 1</option>
              <option value="2">Möte 2</option>
              <option value="3">Möte 3</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label htmlFor="fb-r1" className="block text-sm font-bold text-foreground">
              Hur bra gick mötet? (1–5)
            </label>
            <input
              id="fb-r1"
              type="number"
              min={1}
              max={5}
              value={meetingRating}
              onChange={(e) => setMeetingRating(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="fb-r2" className="block text-sm font-bold text-foreground">
              Hur relevant var innehållet? (1–5)
            </label>
            <input
              id="fb-r2"
              type="number"
              min={1}
              max={5}
              value={relevanceRating}
              onChange={(e) => setRelevanceRating(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="fb-r3" className="block text-sm font-bold text-foreground">
              Hur känns matchningen? (1–5)
            </label>
            <input
              id="fb-r3"
              type="number"
              min={1}
              max={5}
              value={matchFeeling}
              onChange={(e) => setMatchFeeling(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3.5 border border-border text-base text-foreground">
          <input
            type="checkbox"
            checked={helpsReachGoals}
            onChange={(e) => setHelpsReachGoals(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
          <span>Mentorskapet hjälper mig att nå mina mål</span>
        </label>

        <div className="space-y-1.5">
          <label htmlFor="fb-next" className="block text-sm font-bold text-foreground">
            Vad vill du diskutera nästa gång?
          </label>
          <textarea
            id="fb-next"
            rows={2}
            value={nextMeetingWish}
            onChange={(e) => setNextMeetingWish(e.target.value)}
            placeholder="Till exempel: mer fokus på case-träning eller betalda sommarjobb"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          />
        </div>

        {savedNotice && (
          <p aria-live="polite" className="rounded-xl bg-card p-3.5 text-sm font-bold text-foreground border border-border">
            {savedNotice}
          </p>
        )}

        <button
          type="submit"
          className="rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground hover:opacity-90"
        >
          Skicka feedback
        </button>
      </form>

      <section className="card-yellow rounded-2xl p-6 space-y-3">
        <h2 className="text-xl font-bold text-foreground">Känns matchningen inte rätt?</h2>
        <p className="text-base text-foreground">
          Du kan när som helst begära en ny matchning på ett diskret sätt. F1RST tar hand om bytet
          utan att det blir obekvämt.
        </p>
        <button
          type="button"
          onClick={handleRematch}
          className="rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-bold text-foreground hover:bg-secondary"
        >
          Begär ny matchning diskret
        </button>
        {rematchNotice && (
          <p aria-live="polite" className="text-sm font-bold text-foreground">
            {rematchNotice}
          </p>
        )}
      </section>

      {feedback.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-foreground">Inskickad feedback</h2>
          <ul className="space-y-2.5">
            {feedback.map((item) => (
              <li key={item.id} className="rounded-2xl bg-card p-4 border border-border text-sm text-foreground">
                <strong>
                  Möte {item.meetingNumber} ({item.submittedBy})
                </strong>{" "}
                · Möte {item.meetingRating}/5 · Relevans {item.relevanceRating}/5 · Matchning{" "}
                {item.matchFeeling}/5 · Nästa gång: {item.nextMeetingWish}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}