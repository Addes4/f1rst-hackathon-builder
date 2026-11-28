import { Link, createFileRoute } from "@tanstack/react-router";
import { Avatar } from "@/components/natverk/Avatar";
import { primaryButton, secondaryButton } from "@/components/natverk/ui";
import { mentorCapacity } from "@/lib/natverk/assign";
import { avatarFor } from "@/lib/natverk/avatars";
import { MENTORS } from "@/lib/natverk/data";
import { useNatverk } from "@/lib/natverk/store";

export const Route = createFileRoute("/foretag")({
  head: () => ({
    meta: [
      { title: "För företag – Vägen in" },
      { name: "description", content: "Låt era medarbetare bli mentorer och skapa event för unga som saknar kontakter i arbetslivet." },
    ],
  }),
  component: CompanyPage,
});

const STEPS = [
  {
    title: "Medarbetare blir mentorer",
    text: "De skapar en anonym profil, väljer vad de kan erbjuda och hur många timmar i månaden de har. Bolaget verifierar dem.",
  },
  {
    title: "Unga matchas rättvist",
    text: "Unga swipar bland anonyma förslag. Alla matchningar fördelas på en gång, så att så många som möjligt får en mentor och ingen mentor överbokas.",
  },
  {
    title: "Ni öppnar dörren",
    text: "Skapa fikor, studiebesök och mingel på kartan. Öppna för alla eller bara för en skola, en ålder eller en roll.",
  },
];

const PROMISES = [
  "Inga namn, foton, kön eller kontaktuppgifter i profilerna. Kontakten sker i tjänsten tills båda vill ses.",
  "Unga under 18 träffar bara verifierade mentorer, i grupp eller digitalt med en vuxen med.",
  "Varje mentor tar bara emot så många som tiden räcker till: en adept per två timmar i månaden.",
  "Matchningen är förklarad: varje förslag visar varför det kom upp.",
];

function CompanyPage() {
  const { assignment, cohort, events } = useNatverk();
  const hours = MENTORS.reduce((a, m) => a + (m.hoursPerMonth ?? 0), 0);
  const seats = MENTORS.reduce((a, m) => a + mentorCapacity(m), 0);
  const employers = new Set(MENTORS.map((m) => m.employer)).size;

  const stats = [
    { label: "Bolag med mentorer", value: employers },
    { label: "Mentortimmar per månad", value: hours },
    { label: "Platser för adepter", value: seats },
    { label: "Adepter med mentor", value: `${assignment.assignedCount} av ${cohort.length}` },
    { label: "Event på kartan", value: events.length },
  ];

  return (
    <div className="space-y-12">
      <section className="max-w-3xl space-y-4">
        <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">För företag</p>
        <h1 className="text-4xl font-semibold text-foreground">Ge unga de kontakter de inte har.</h1>
        <p className="text-lg text-muted-foreground">
          Många jobb går via kontakter. Vägen in låter era medarbetare dela sitt nätverk och sin erfarenhet med unga som
          saknar det, en timme i taget, utan att ni behöver bygga ett eget program.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/profil" className={primaryButton}>
            Bli mentor
          </Link>
          <Link to="/event" className={secondaryButton}>
            Skapa ett event
          </Link>
        </div>
      </section>

      <section aria-label="Nyckeltal" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-5">
            <p className="text-3xl font-semibold tabular-nums text-foreground">{s.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <div key={s.title} className="space-y-2 rounded-2xl border border-border bg-card p-6">
            <p className="text-sm tabular-nums text-muted-foreground">{i + 1}</p>
            <h2 className="text-lg font-semibold">{s.title}</h2>
            <p className="text-base text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Det här lovar plattformen</h2>
          <ul className="space-y-2">
            {PROMISES.map((p) => (
              <li key={p} className="flex gap-3 text-base">
                <span aria-hidden className="text-[var(--status-pass)]">✓</span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <h2 className="text-xl font-semibold">Mentorer som redan är med</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {MENTORS.slice(0, 8).map((m) => (
              <li key={m.id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5">
                <Avatar preset={avatarFor(m)} size={36} />
                <span className="text-sm">
                  <span className="block font-medium">{m.employer}</span>
                  <span className="text-muted-foreground">{m.title}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
