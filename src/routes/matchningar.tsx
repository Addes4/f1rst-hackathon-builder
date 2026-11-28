import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ProfileCard, inputClass, primaryButton, secondaryButton } from "@/components/natverk/ui";
import { Avatar } from "@/components/natverk/Avatar";
import { mentorCapacity } from "@/lib/natverk/assign";
import { avatarFor } from "@/lib/natverk/avatars";
import { headline } from "@/lib/natverk/match";
import { useNatverk } from "@/lib/natverk/store";
import type { Suggestion } from "@/lib/natverk/types";

export const Route = createFileRoute("/matchningar")({
  head: () => ({ meta: [{ title: "Matchningar – Vägen in" }] }),
  component: MatchesPage,
});

function MatchesPage() {
  const { profile, suggestions, swipes, matches, needsRanking, effectiveRanking, setRanking, assignment, hydrated } = useNatverk();

  if (!hydrated) return null;
  if (!profile) {
    return (
      <p className="text-base text-muted-foreground">
        <Link to="/profil" className="underline">Skapa en profil</Link> för att få förslag och matchningar.
      </p>
    );
  }

  const liked = suggestions.filter((s) => swipes[s.profile.id] === "like" && !s.likesYouBack);
  const unanswered = suggestions.filter((s) => !swipes[s.profile.id]).length;
  const mine = assignment.assignments.find((a) => a.menteeId === profile.id);

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-foreground">Matchningar</h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Här ser du dem som också har sagt ja till dig. Varje adept får en mentor. Har du flera matchningar väljer du i
          vilken ordning du helst vill ha dem.
        </p>
        {unanswered > 0 && (
          <p className="text-base">
            Du har {unanswered} förslag kvar att swipa på. <Link to="/" className="underline">Fortsätt swipa</Link>
          </p>
        )}
      </header>

      {matches.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-6 text-base text-muted-foreground">Inga matchningar ännu.</p>
      )}

      {profile.role === "mentor" && matches.length > 0 && (
        <ul className="grid gap-5 md:grid-cols-2">
          {matches.map((m) => (
            <li key={m.profile.id} className="rounded-2xl border border-border bg-card p-6">
              <ProfileCard profile={m.profile} score={m.score} reasons={m.reasons} compact />
            </li>
          ))}
        </ul>
      )}

      {profile.role === "adept" && needsRanking && <RankMatches matches={matches} onDone={setRanking} />}

      {profile.role === "adept" && !needsRanking && matches.length > 0 && mine && (
        <section className="space-y-5">
          {mine.mentorId ? (
            <AssignedMentor
              match={matches.find((m) => m.profile.id === mine.mentorId)}
              rank={mine.rank}
              explanation={mine.explanation}
            />
          ) : (
            <div className="rounded-2xl border border-border bg-card p-6">
              <h2 className="text-xl font-semibold">Ingen mentor ledig just nu</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-muted-foreground">
                {mine.explanation.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              <Link to="/event" className={`${secondaryButton} mt-4`}>
                Hitta event
              </Link>
            </div>
          )}

          {effectiveRanking.length > 1 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">Din ordning</h2>
                <button type="button" className="text-sm underline underline-offset-4" onClick={() => setRanking([])}>
                  Ändra ordning
                </button>
              </div>
              <ol className="space-y-2">
                {effectiveRanking.map((id, i) => {
                  const m = matches.find((x) => x.profile.id === id);
                  if (!m) return null;
                  const isMine = id === mine.mentorId;
                  return (
                    <li key={id} className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3 ${isMine ? "border-primary" : "border-border"}`}>
                      <span className="flex items-center gap-2.5">
                        <span className="tabular-nums text-muted-foreground">{i + 1}.</span>
                        <Avatar preset={avatarFor(m.profile)} size={28} />
                        <span className="font-medium">{headline(m.profile)}</span>
                        <span className="text-muted-foreground"> · {m.profile.title}</span>
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {isMine ? "Din mentor" : `${assignment.load[id] ?? 0} av ${mentorCapacity(m.profile)} platser tagna`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Så fördelas alla adepter i gruppen: <Link to="/tilldelning" className="underline">se tilldelningen</Link>.
          </p>
        </section>
      )}

      {liked.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-foreground">Du sa ja, men det blev ingen matchning</h2>
          <p className="text-base text-muted-foreground">De har inte plats just nu eller söker någon med annan inriktning.</p>
          <ul className="space-y-2">
            {liked.map((s) => (
              <li key={s.profile.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3">
                <span className="font-medium">{headline(s.profile)}</span>
                <span className="text-muted-foreground">{s.profile.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function RankMatches({ matches, onDone }: { matches: Suggestion[]; onDone: (ids: string[]) => void }) {
  const [order, setOrder] = useState<string[]>([]);
  const pick = (id: string) => setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const complete = order.length === matches.length;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-xl font-semibold">Du fick {matches.length} matchningar. Välj din favorit.</h2>
        <p className="mt-2 max-w-2xl text-base text-muted-foreground">
          Du får en mentor. Klicka på matchningarna i den ordning du helst vill ha dem. Om din favorit redan behövs av
          någon som inte har något annat alternativ, får du nästa på din lista. Så får alla i gruppen en mentor.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={primaryButton} disabled={!complete} onClick={() => onDone(order)}>
            {complete ? "Skicka in mina val" : `Välj ${matches.length - order.length} till`}
          </button>
          {order.length > 0 && (
            <button type="button" className={secondaryButton} onClick={() => setOrder([])}>
              Börja om
            </button>
          )}
        </div>
      </div>
      <ul className="grid gap-5 md:grid-cols-2">
        {matches.map((m) => {
          const pos = order.indexOf(m.profile.id);
          return (
            <li key={m.profile.id}>
              <button
                type="button"
                onClick={() => pick(m.profile.id)}
                aria-pressed={pos >= 0}
                className={`w-full rounded-2xl border bg-card p-6 text-left transition-colors ${pos >= 0 ? "border-primary" : "border-border hover:border-foreground/40"}`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wide text-[var(--status-pass)]">Matchning</span>
                  <span
                    className={`flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-sm font-semibold ${
                      pos >= 0 ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"
                    }`}
                  >
                    {pos >= 0 ? `Nr ${pos + 1}` : "Välj"}
                  </span>
                </div>
                <ProfileCard profile={m.profile} score={m.score} reasons={m.reasons} compact />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function AssignedMentor({ match, rank, explanation }: { match: Suggestion | undefined; rank: number | null; explanation: string[] }) {
  const { messages, sendMessage } = useNatverk();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  if (!match) return null;
  const sent = messages[match.profile.id];

  return (
    <div className="space-y-4 rounded-2xl border border-primary bg-card p-6">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--status-pass)]">
        Din mentor · {rank === 1 ? "ditt förstahandsval" : `ditt ${rank}:a-handsval`}
      </p>
      <ProfileCard profile={match.profile} score={match.score} reasons={match.reasons} />
      {rank !== 1 && explanation.length > 0 && (
        <div className="rounded-lg bg-muted p-3.5 text-sm">
          <p className="font-medium">Varför inte ditt förstahandsval?</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {explanation.slice(1).map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      {match.safetyNote && <p className="rounded-lg border border-border p-3 text-sm">{match.safetyNote}</p>}
      {sent ? (
        <div className="rounded-lg bg-muted p-3.5 text-sm">
          <p className="font-medium">Din hälsning är skickad</p>
          <p className="mt-1 text-muted-foreground">"{sent}"</p>
        </div>
      ) : open ? (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            sendMessage(match.profile.id, draft.trim());
            setOpen(false);
          }}
        >
          <label htmlFor="msg" className="block text-sm font-medium">
            Hälsning till {headline(match.profile)}
          </label>
          <textarea
            id="msg"
            rows={3}
            className={inputClass}
            placeholder="Hej! Jag skulle gärna höra hur du tog dig in i branschen. Kan vi ta en digital fika?"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="flex gap-2">
            <button type="submit" className={primaryButton}>
              Skicka
            </button>
            <button type="button" className={secondaryButton} onClick={() => setOpen(false)}>
              Avbryt
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className={primaryButton} onClick={() => setOpen(true)}>
          Skriv en första hälsning
        </button>
      )}
    </div>
  );
}
