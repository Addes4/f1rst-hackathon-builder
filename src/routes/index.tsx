import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, EyeOff, Scale, Sparkles } from "lucide-react";
import { Logo } from "@/components/bridge/AppLayout";
import { AnonymousMark } from "@/components/bridge/BridgeAvatar";
import { btn } from "@/components/bridge/ui";
import { DEMO_ADEPTS, DEMO_MENTORS } from "@/lib/bridge/demo";
import { explain } from "@/lib/bridge/match";
import { buildPlan } from "@/lib/bridge/plan";
import { useBridge } from "@/lib/bridge/store";
import { DEFAULT_WEIGHTS } from "@/lib/bridge/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Meant2B – Better matches. Meaningful meetings. Real opportunities." },
      { name: "description", content: "Rätt kontakt kan förändra en framtid. Anonym matchning, personliga mentorskapsprogram och rättvis tillgång till professionella nätverk." },
    ],
  }),
  component: Landing,
});

const NODES = [
  { x: 300, y: 70, label: "Entreprenörskap" },
  { x: 300, y: 140, label: "Teknik" },
  { x: 300, y: 210, label: "Karriärambitioner" },
  { x: 300, y: 280, label: "Personlig utveckling" },
  { x: 300, y: 350, label: "Gemensamma intressen" },
];

function HeroIllustration() {
  return (
    <svg viewBox="0 0 600 420" className="h-auto w-full" role="img" aria-label="Två anonyma profiler kopplas samman genom gemensamma ambitioner och intressen">
      <defs>
        <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="#DDECE2" />
        </pattern>
      </defs>
      <rect width="600" height="420" rx="24" fill="url(#dots)" />
      {NODES.map((n, i) => (
        <g key={n.label}>
          <path className="bridge-line" style={{ animationDelay: `${i * 0.15}s` }} d={`M110 210 C 190 210, 210 ${n.y}, ${n.x - 70} ${n.y}`} stroke="#173D32" strokeOpacity={0.35} strokeWidth={1.6} fill="none" />
          <path className="bridge-line" style={{ animationDelay: `${0.3 + i * 0.15}s` }} d={`M${n.x + 70} ${n.y} C 390 ${n.y}, 410 210, 490 210`} stroke="#173D32" strokeOpacity={0.35} strokeWidth={1.6} fill="none" />
          <g className="bridge-node" style={{ animationDelay: `${0.6 + i * 0.12}s` }}>
            <rect x={n.x - 72} y={n.y - 16} width={144} height={32} rx={8} fill={i === 2 ? "#D5ED9F" : "#FFFFFF"} stroke="#E2E7E0" />
            <text x={n.x} y={n.y + 5} textAnchor="middle" fontSize="13" fontFamily="Inter, sans-serif" fill="#17231E">
              {n.label}
            </text>
          </g>
        </g>
      ))}
      {[{ x: 70, id: "A-8R3", label: "Adept" }, { x: 530, id: "M-4K7", label: "Mentor" }].map((p) => (
        <g key={p.id}>
          <circle cx={p.x} cy={210} r={44} fill="#FFFFFF" stroke="#173D32" strokeWidth={2} />
          <circle cx={p.x} cy={210} r={26} fill="none" stroke="#68756E" strokeDasharray="4 5" strokeWidth={2} />
          <circle cx={p.x} cy={210} r={5} fill="#173D32" />
          <text x={p.x} y={276} textAnchor="middle" fontSize="12" fontFamily="Inter, sans-serif" fill="#68756E">{p.label}</text>
          <text x={p.x} y={293} textAnchor="middle" fontSize="13" fontWeight="600" fontFamily="Inter, sans-serif" fill="#17231E">{p.id}</text>
        </g>
      ))}
    </svg>
  );
}

function Landing() {
  const b = useBridge();
  const navigate = useNavigate();
  const adept = DEMO_ADEPTS[0]!;
  const mentor = DEMO_MENTORS[0]!;
  const ex = explain(adept, mentor, DEFAULT_WEIGHTS);
  const plan = buildPlan(adept, mentor, DEFAULT_WEIGHTS);

  const startDemo = () => {
    b.update((s) => ({ ...s, role: "adept", adeptId: "A1" }));
    navigate({ to: "/oversikt" });
  };
  const go = (role: "adept" | "mentor") => {
    b.update((s) => ({ ...s, role }));
    navigate({ to: "/profil" });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <nav className="flex items-center gap-1 text-sm">
          <a href="#sa-fungerar-det" className={btn.ghost}>Så fungerar det</a>
          <a href="#for-vem" className={btn.ghost}>För vem</a>
          <button type="button" className={btn.secondary} onClick={startDemo}>Starta demo</button>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 lg:grid-cols-[1.05fr_1fr] lg:pt-14">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Better matches. Meaningful meetings. Real opportunities.
          </p>
          <h1 className="text-[2.6rem] leading-[1.05] text-foreground sm:text-[3.4rem]">Rätt kontakt kan förändra en framtid.</h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            Meant2B hjälper unga och yrkesverksamma att hitta meningsfulla relationer genom intelligent matchning, personliga mentorskapsprogram och
            rättvis tillgång till professionella nätverk.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={btn.primary} onClick={() => go("adept")}>
              Hitta en mentor <ArrowRight size={16} aria-hidden />
            </button>
            <button type="button" className={btn.secondary} onClick={() => go("mentor")}>
              Bli mentor
            </button>
          </div>
          <button type="button" onClick={startDemo} className="text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground">
            Starta hackathonets demo
          </button>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <HeroIllustration />
        </div>
      </section>

      <section id="sa-fungerar-det" className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3">
          {[
            { n: "01", t: "Berätta vem du är", d: "Ambitioner, erfarenheter, intressen och hur du vill ses. Inga foton, och du väljer själv vad som används i matchningen." },
            { n: "02", t: "Hitta rätt matchning", d: "Matchningen ser på ambitioner, erfarenhet, intressen och kommunikation, aldrig på namn eller utseende. Hela gruppen optimeras på en gång." },
            { n: "03", t: "Bygg en meningsfull relation", d: "Varje par får en egen plan med tre möten, samtalsämnen och frågor. Själva samtalet är ert, ingen AI lyssnar." },
          ].map((s) => (
            <div key={s.n} className="space-y-2">
              <p className="font-[Manrope] text-sm font-bold text-muted-foreground">{s.n}</p>
              <h2 className="text-xl">{s.t}</h2>
              <p className="text-[15px] leading-relaxed text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2">
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"><EyeOff size={14} aria-hidden /> Anonym matchning</p>
          <h2 className="text-3xl">Matchad på det som spelar roll.</h2>
          <p className="text-[15px] leading-relaxed text-muted-foreground">
            Under matchningen visas bara ett anonymt id. Namn, avatar, kön och kontaktuppgifter döljs, och fritext tvättas från namn och nummer innan den
            används. Poängen är ett förklarbart relevansvärde, inte en sannolikhet för att mentorskapet lyckas. Avatarer garanterar inte att fördomar
            försvinner, men de minskar utrymmet för dem.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5" aria-label="Förhandsvisning av en riktig matchning ur demodatan">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AnonymousMark size={44} />
              <div>
                <p className="text-xs text-muted-foreground">Rekommenderad mentor</p>
                <p className="font-semibold">{mentor.anonId}</p>
              </div>
            </div>
            <p className="font-[Manrope] text-3xl font-bold tabular-nums">{ex.score}</p>
          </div>
          <p className="mt-4 text-sm leading-relaxed">{ex.text}</p>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {ex.sharedInterests.map((s) => (
              <span key={s} className="rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">{s}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2">
          <div className="order-2 rounded-xl border border-border bg-background p-5 lg:order-1" aria-label="Förhandsvisning av en mötesplan ur demodatan">
            <ol className="space-y-4">
              {plan.meetings.map((m) => (
                <li key={m.index} className="flex gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{m.index}</span>
                  <div>
                    <p className="font-semibold">{m.title}</p>
                    <p className="text-sm text-muted-foreground">{m.topics[0]?.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="order-1 space-y-4 lg:order-2">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"><Sparkles size={14} aria-hidden /> Personliga mötesplaner</p>
            <h2 className="text-3xl">Ni vet vad ni ska prata om.</h2>
            <p className="text-[15px] leading-relaxed text-muted-foreground">
              När ett par har matchats skapas tre möten med tema, mål, agenda, samtalsämnen och frågor byggda på just era profiler. Två olika par får
              två olika planer. Planen är ett stöd, inte ett manus, och den förbättras av er frivilliga feedback.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-4 px-5 py-16">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground"><Scale size={14} aria-hidden /> Rättvis tidsfördelning</p>
        <h2 className="max-w-2xl text-3xl">Företagens tid räcker längre när den fördelas rätt.</h2>
        <p className="max-w-3xl text-[15px] leading-relaxed text-muted-foreground">
          Studiebesök, intervjuträning och cv-granskning fördelas med en regelbaserad optimering. Säkerhetsregler för minderåriga, tider och gruppstorlek
          är hårda krav. Initiativ som inte fick tid förra månaden går först, och varje initiativ får minst en timme när det går.
        </p>
      </section>

      <section id="for-vem" className="border-t border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 md:grid-cols-3">
          {[
            { t: "För unga", d: "En mentor som passar dina mål, tydliga möten och kortare aktiviteter som intervjuträning och studiebesök. Behöver du jobb snabbt prioriteras det." },
            { t: "För mentorer", d: "Färdiga mötesplaner, tydlig tidsåtgång och en adept som faktiskt matchar det du kan." },
            { t: "För företag och organisationer", d: "Ett sätt att ge unga kontakter utan att bygga ett eget program, med uppföljning av tid och säkerhet." },
          ].map((s) => (
            <div key={s.t} className="space-y-2">
              <h3 className="text-lg">{s.t}</h3>
              <p className="text-[15px] leading-relaxed text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-10 text-sm text-muted-foreground">
        <Logo />
        <p className="flex items-center gap-2"><CalendarClock size={14} aria-hidden /> Demoversion med fiktiva profiler. Byggd för F1RST och Forum för innanförskap.</p>
        <Link to="/admin" onClick={() => b.set("role", "admin")} className="underline underline-offset-4">Programansvarig</Link>
      </footer>
    </div>
  );
}
