import { createFileRoute } from "@tanstack/react-router";
import { ALLOCATION_RULES, SAFETY_RULES } from "@/engine";

export const Route = createFileRoute("/regler")({
  head: () => ({
    meta: [
      { title: "Regler – Kontaktbanken" },
      {
        name: "description",
        content: "Säkerhetsregler för minderåriga och fördelningsregler i Kontaktbanken.",
      },
      { property: "og:title", content: "Regler – Kontaktbanken" },
      {
        property: "og:description",
        content: "Säkerhetsregler för minderåriga och fördelningsregler i Kontaktbanken.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RulesPage,
});

function RulesPage() {
  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">Regler</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Säkerhetsreglerna för minderåriga styr alltid. Fördelningsreglerna avgör hur tiden delas
          när önskemålen är fler än timmarna.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="sakerhetsregler-rubrik" className="card-mint rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 id="sakerhetsregler-rubrik" className="text-2xl font-bold text-foreground">
            Säkerhetsregler
          </h2>
          <ol className="space-y-3 list-decimal pl-5 text-base text-foreground">
            {SAFETY_RULES.map((rule) => (
              <li key={rule} className="pl-1 leading-relaxed">
                {rule}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="fordelningsregler-rubrik" className="card-lilac rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 id="fordelningsregler-rubrik" className="text-2xl font-bold text-foreground">
            Fördelningsregler
          </h2>
          <ol className="space-y-3 list-decimal pl-5 text-base text-foreground">
            {ALLOCATION_RULES.map((rule) => (
              <li key={rule} className="pl-1 leading-relaxed">
                {rule}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}