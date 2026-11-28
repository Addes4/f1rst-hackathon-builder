import { createFileRoute } from "@tanstack/react-router";
import { useKontaktbanken } from "@/lib/kontaktbanken-store";

export const Route = createFileRoute("/kontroller")({
  head: () => ({
    meta: [
      { title: "Kontroller – Kontaktbanken" },
      {
        name: "description",
        content: "Automatiska kontroller av säkerhets- och fördelningsregler i Kontaktbanken.",
      },
      { property: "og:title", content: "Kontroller – Kontaktbanken" },
      {
        property: "og:description",
        content: "Automatiska kontroller av säkerhets- och fördelningsregler i Kontaktbanken.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChecksPage,
});

function ChecksPage() {
  const { allocation } = useKontaktbanken();

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">Kontroller</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Varje regel kontrolleras mot den aktuella fördelningen och visas som klarad eller ej
          klarad.
        </p>
      </section>

      {allocation.checks.length > 0 ? (
        <ul className="space-y-4">
          {allocation.checks.map((check) => (
            <li
              key={check.id}
              className="rounded-2xl border p-5"
              style={{
                backgroundColor: check.passed ? "var(--status-pass-bg)" : "var(--status-fail-bg)",
                borderColor: check.passed ? "var(--status-pass)" : "var(--status-fail)",
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-foreground">{check.title}</h2>
                <span
                  className="rounded-lg px-3 py-1 text-sm font-bold"
                  style={{
                    color: check.passed ? "var(--status-pass)" : "var(--status-fail)",
                    backgroundColor: "var(--card)",
                  }}
                >
                  {check.passed ? "Klarar" : "Klarar inte"}
                </span>
              </div>
              <p className="mt-2 text-base text-foreground">{check.explanation}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card-blue rounded-2xl p-6 space-y-2">
          <h2 className="text-xl font-bold text-foreground">Inga kontroller har körts ännu</h2>
          <p className="text-base text-foreground">
            När den riktiga fördelningsmotorn kopplas in i{" "}
            <code className="font-bold">src/engine/index.ts</code> visas alla säkerhets- och
            fördelningskontroller här som gröna (klarar) eller röda (klarar inte) med en förklaring
            per rad.
          </p>
        </div>
      )}
    </div>
  );
}