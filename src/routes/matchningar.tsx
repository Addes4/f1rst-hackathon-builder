import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ProfileCard, inputClass, primaryButton, secondaryButton } from "@/components/natverk/ui";
import { headline } from "@/lib/natverk/match";
import { useNatverk } from "@/lib/natverk/store";

export const Route = createFileRoute("/matchningar")({
  head: () => ({ meta: [{ title: "Matchningar – F1RST Nätverk" }] }),
  component: MatchesPage,
});

function MatchesPage() {
  const { profile, suggestions, swipes, matches, messages, sendMessage, hydrated } = useNatverk();
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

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

  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-foreground">Matchningar</h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Här ser du dem som har sagt ja till dig också. Ni är fortfarande anonyma. Skriv en första hälsning här i
          appen, så delas inga kontaktuppgifter.
        </p>
        {unanswered > 0 && (
          <p className="text-base">
            Du har {unanswered} förslag kvar att swipa på. <Link to="/" className="underline">Fortsätt swipa</Link>
          </p>
        )}
      </header>

      {matches.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card p-6 text-base text-muted-foreground">Inga matchningar ännu.</p>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2">
          {matches.map((m) => {
            const sent = messages[m.profile.id];
            const open = openId === m.profile.id;
            return (
              <li key={m.profile.id} className="space-y-4 rounded-2xl border border-border bg-card p-6">
                <p className="text-xs font-medium uppercase tracking-wide text-[var(--status-pass)]">Matchning</p>
                <ProfileCard profile={m.profile} score={m.score} reasons={m.reasons} compact />
                {m.safetyNote && <p className="rounded-lg border border-border p-3 text-sm">{m.safetyNote}</p>}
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
                      sendMessage(m.profile.id, draft.trim());
                      setDraft("");
                      setOpenId(null);
                    }}
                  >
                    <label htmlFor={`msg-${m.profile.id}`} className="block text-sm font-medium">
                      Hälsning till {headline(m.profile)}
                    </label>
                    <textarea
                      id={`msg-${m.profile.id}`}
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
                      <button type="button" className={secondaryButton} onClick={() => setOpenId(null)}>
                        Avbryt
                      </button>
                    </div>
                  </form>
                ) : (
                  <button type="button" className={primaryButton} onClick={() => setOpenId(m.profile.id)}>
                    Skriv en första hälsning
                  </button>
                )}
              </li>
            );
          })}
        </ul>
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
