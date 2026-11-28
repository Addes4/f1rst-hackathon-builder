import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Avatar } from "@/components/natverk/Avatar";
import { inputClass } from "@/components/natverk/ui";
import { avatarFor } from "@/lib/natverk/avatars";
import { assignMentors, mentorCapacity, type AssignmentResult } from "@/lib/natverk/assign";
import { MENTORS } from "@/lib/natverk/data";
import { headline } from "@/lib/natverk/match";
import { useNatverk } from "@/lib/natverk/store";
import type { Profile } from "@/lib/natverk/types";

export const Route = createFileRoute("/tilldelning")({
  head: () => ({ meta: [{ title: "Tilldelning – Vägen in" }] }),
  component: AssignmentPage,
});

const mentorById = new Map(MENTORS.map((m) => [m.id, m]));
const mentorLabel = (id: string | null) => {
  if (!id) return "–";
  const m = mentorById.get(id);
  return m ? headline(m) : id;
};

const RULES = [
  "Bara ömsesidiga matchningar: båda har sagt ja.",
  "Unga under 18 får bara verifierade mentorer.",
  "Så många adepter som möjligt får en mentor.",
  "Måste någon bli utan går de som saknar kontakter eller är först i familjen att plugga först.",
  "Sedan så bra val som möjligt för hela gruppen: hellre två andrahandsval än ett förstahandsval och ett fjärdehandsval.",
  "Varje mentor tar emot en adept per två timmar i månaden.",
];

function AssignmentPage() {
  const { cohort, assignment, profile, needsRanking, hydrated } = useNatverk();
  const [cancelled, setCancelled] = useState("");

  const after: AssignmentResult | null = useMemo(() => {
    if (!cancelled) return null;
    const mentors = MENTORS.filter((m) => m.id !== cancelled);
    const reduced = cohort.map((c) => ({ ...c, ranking: c.ranking.filter((id) => id !== cancelled) }));
    return assignMentors(reduced, mentors);
  }, [cancelled, cohort]);

  if (!hydrated) return null;
  const shown = after ?? assignment;
  const changed = after
    ? after.assignments.filter((a) => assignment.assignments.find((b) => b.menteeId === a.menteeId)?.mentorId !== a.mentorId)
    : [];
  const usedMentors = MENTORS.filter((m) => (shown.load[m.id] ?? 0) > 0 || (assignment.load[m.id] ?? 0) > 0);

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold text-foreground">Tilldelning</h1>
        <p className="max-w-3xl text-base text-muted-foreground">
          När alla har swipat och rangordnat sina matchningar fördelas mentorerna för hela gruppen på en gång. Så
          kan två personer inte "ta" samma mentor, och ingen blir utan i onödan.
        </p>
        <p className="text-2xl font-semibold tabular-nums">
          {shown.assignedCount} av {cohort.length} adepter har en mentor
        </p>
        {profile?.role === "adept" && needsRanking && (
          <p className="text-base">
            Du är inte med än: <Link to="/matchningar" className="underline">rangordna dina matchningar</Link>.
          </p>
        )}
        {!profile && (
          <p className="text-base text-muted-foreground">
            <Link to="/profil" className="underline">Skapa en profil</Link> för att själv vara med i gruppen.
          </p>
        )}
      </header>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Reglerna</h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-base">
            {RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </div>
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Kontroller</h2>
          <ul className="space-y-2">
            {shown.checks.map((c) => (
              <li key={c.id} className="rounded-xl border border-border bg-card px-4 py-3">
                <p className="flex items-start gap-2 font-medium">
                  <span className={c.passed ? "text-[var(--status-pass)]" : "text-destructive"} aria-hidden>
                    {c.passed ? "✓" : "✕"}
                  </span>
                  <span>
                    {c.label}
                    <span className="sr-only">{c.passed ? " (klarar)" : " (klarar inte)"}</span>
                  </span>
                </p>
                <p className="ml-6 text-sm text-muted-foreground">{c.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Vem fick vem</h2>
          <div className="flex items-center gap-2">
            <label htmlFor="aterbud" className="text-sm font-medium">
              Testa ett återbud
            </label>
            <select id="aterbud" className={`${inputClass} w-auto py-2`} value={cancelled} onChange={(e) => setCancelled(e.target.value)}>
              <option value="">Inget återbud</option>
              {usedMentors.map((m) => (
                <option key={m.id} value={m.id}>
                  {headline(m)} lämnar återbud
                </option>
              ))}
            </select>
          </div>
        </div>
        {after && (
          <p role="status" className="rounded-lg border border-border bg-card px-4 py-3 text-base">
            {changed.length === 0
              ? "Ingen behövde flyttas."
              : `${changed.length} ${changed.length === 1 ? "adept fick" : "adepter fick"} en ny mentor. Alla berörda ser ändringen. Övriga behåller sin mentor.`}
          </p>
        )}
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-left text-[15px]">
            <thead className="border-b border-border text-sm text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Adept</th>
                <th className="px-4 py-3 font-medium">Matchningar i ordning</th>
                <th className="px-4 py-3 font-medium">Mentor</th>
                <th className="px-4 py-3 font-medium">Val</th>
                <th className="px-4 py-3 font-medium">Varför</th>
              </tr>
            </thead>
            <tbody>
              {cohort.map((c) => {
                const a = shown.assignments.find((x) => x.menteeId === c.profile.id);
                const moved = changed.some((x) => x.menteeId === c.profile.id);
                const ranking = after ? c.ranking.filter((id) => id !== cancelled) : c.ranking;
                return (
                  <tr key={c.profile.id} className={`border-b border-border last:border-0 align-top ${moved ? "bg-muted" : ""}`}>
                    <td className="px-4 py-3 font-medium">
                      <span className="flex items-center gap-2.5">
                        <Avatar preset={avatarFor(c.profile)} size={28} />
                        <span>
                          {headline(c.profile)}
                          {c.isMe && <span className="ml-2 rounded-full border border-foreground px-2 py-0.5 text-xs">Du</span>}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{ranking.length ? ranking.map((id) => mentorById.get(id)?.field.toLowerCase() + " · " + id).join(", ") : "–"}</td>
                    <td className="px-4 py-3">
                      {a?.mentorId && mentorById.get(a.mentorId) ? (
                        <span className="flex items-center gap-2.5">
                          <Avatar preset={avatarFor(mentorById.get(a.mentorId) as Profile)} size={28} />
                          {mentorLabel(a.mentorId)}
                        </span>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{a?.mentorId ? `${c.ranking.indexOf(a.mentorId) + 1}:a` : "–"}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {moved
                        ? `Ny mentor efter återbudet: ${a?.mentorId ? `${c.ranking.indexOf(a.mentorId) + 1}:a-handsval på den ursprungliga listan` : "ingen ledig just nu, erbjuds gruppmentorskap och event"}.`
                        : after && a?.mentorId
                          ? "Behåller sin mentor."
                          : a?.explanation.join(" ")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Mentorernas platser</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {usedMentors.map((m) => {
            const out = m.id === cancelled;
            return (
              <li key={m.id} className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
                <span className={out ? "text-muted-foreground line-through" : ""}>
                  {headline(m)} <span className="text-muted-foreground">· {m.id}</span>
                </span>
                <span className="tabular-nums text-sm text-muted-foreground">
                  {out ? "återbud" : `${shown.load[m.id] ?? 0} av ${mentorCapacity(m)}`}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
