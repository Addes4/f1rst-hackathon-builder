import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { generateConversationPromptsFn } from "@/lib/mentor-ai.functions";
import { useMentorStore } from "@/lib/mentor-store";

export const Route = createFileRoute("/assistent")({
  head: () => ({
    meta: [
      { title: "Samtalsassistent – F1RST Mentor" },
      {
        name: "description",
        content: "AI-baserad samtalsassistent som ger naturliga samtalsförslag under mötet.",
      },
      { property: "og:title", content: "Samtalsassistent – F1RST Mentor" },
      {
        property: "og:description",
        content: "AI-baserad samtalsassistent som ger naturliga samtalsförslag under mötet.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});

const DEFAULT_PROMPTS = [
  "Vad var det senaste du lärde dig som faktiskt förvånade dig inom AI eller entreprenörskap?",
  "Om du fick testa ett jobb i två veckor helt utan risk – vilken roll skulle du välja?",
  "Vilket hinder känns störst just nu inför att söka en betald sommarpraktik?",
  "Vad önskar du att någon hade berättat för dig när du själv tog ditt första steg i branschen?",
];

function AssistantPage() {
  const { matches, mentors, mentees, activeMatchId } = useMentorStore();
  const [situation, setSituation] = useState("Vi har lärt känna varandra men vill komma djupare in på karriär och nästa steg.");
  const [prompts, setPrompts] = useState<string[]>(DEFAULT_PROMPTS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeMatch = matches.find((m) => m.id === activeMatchId) ?? matches[0];
  const mentor = mentors.find((m) => m.id === activeMatch?.mentorId);
  const mentee = mentees.find((b) => b.id === activeMatch?.menteeId);

  const handleGenerate = async () => {
    if (!mentor || !mentee) return;
    setLoading(true);
    setError(null);
    try {
      const result = await generateConversationPromptsFn({
        data: { mentor, mentee, situation: situation.trim() || "Vi behöver nya naturliga samtalsämnen." },
      });
      setPrompts(result);
    } catch {
      setError("Kunde inte hämta nya samtalsförslag just nu. Försök igen.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">AI-baserad samtalsassistent</h1>
        <p className="text-lg text-muted-foreground">
          Känns samtalet lite stelt eller vet ni inte vad ni ska prata om härnäst? Få konkreta,
          personliga frågeförslag anpassade efter era gemensamma intressen och mål.
        </p>
      </section>

      <section className="card-lilac rounded-2xl p-6 space-y-4">
        <p className="text-sm font-bold text-foreground">
          Aktivt par: {mentor?.anonymousCode} + {mentee?.anonymousCode}
        </p>
        <div className="space-y-1.5">
          <label htmlFor="assistent-lage" className="block text-base font-bold text-foreground">
            Var är ni i samtalet just nu?
          </label>
          <textarea
            id="assistent-lage"
            rows={2}
            value={situation}
            onChange={(e) => setSituation(e.target.value)}
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          />
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="rounded-xl bg-primary px-6 py-3 text-base font-bold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Tar fram förslag..." : "Ge mig nya samtalsförslag"}
        </button>
        {error && (
          <p role="alert" className="rounded-xl bg-card p-3.5 text-sm font-bold text-destructive border border-destructive">
            {error}
          </p>
        )}
      </section>

      <section aria-labelledby="forslag-rubrik" className="space-y-3">
        <h2 id="forslag-rubrik" className="text-2xl font-bold text-foreground">
          Samtalsförslag för mötet
        </h2>
        <ul className="space-y-3">
          {prompts.map((item) => (
            <li key={item} className="card-yellow rounded-2xl p-5 text-lg font-medium text-foreground">
              “{item}”
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}