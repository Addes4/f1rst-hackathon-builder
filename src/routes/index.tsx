import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ProfileCard, primaryButton, secondaryButton } from "@/components/natverk/ui";
import { useNatverk } from "@/lib/natverk/store";
import type { SwipeChoice } from "@/lib/natverk/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vägen in – hitta din mentor" },
      { name: "description", content: "Mentorer från bolag som vill hjälpa unga in. Anonym matchning: swipa bland åtta förslag och se dina matchningar." },
    ],
  }),
  component: SwipePage,
});

const THRESHOLD = 110;

function SwipePage() {
  const { profile, suggestions, swipes, swipe, resetSwipes, matches, hydrated } = useNatverk();
  const [drag, setDrag] = useState({ x: 0, active: false });
  const [leaving, setLeaving] = useState<SwipeChoice | null>(null);
  const start = useRef<number | null>(null);

  const remaining = suggestions.filter((s) => !swipes[s.profile.id]);
  const current = remaining[0];
  const done = suggestions.length > 0 && remaining.length === 0;
  const index = suggestions.length - remaining.length;

  const decide = useCallback(
    (choice: SwipeChoice) => {
      if (!current || leaving) return;
      setLeaving(choice);
      window.setTimeout(() => {
        swipe(current.profile.id, choice);
        setLeaving(null);
        setDrag({ x: 0, active: false });
      }, 220);
    },
    [current, leaving, swipe],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") decide("like");
      if (e.key === "ArrowLeft") decide("pass");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide]);

  if (!hydrated) return null;

  if (!profile) {
    return (
      <section className="mx-auto max-w-xl space-y-6 py-10 text-center">
        <h1 className="text-4xl font-semibold text-foreground">Kontakter ska inte bero på vem man råkar känna.</h1>
        <p className="text-lg text-muted-foreground">
          Medarbetare på bolag som vill hjälpa unga ställer upp som mentorer. Fyll i din bakgrund, dina mål och din
          utbildning, så får du åtta anonyma förslag som liknar dig eller dina ambitioner. Swipa, och se vilka som vill
          träffa dig också.
        </p>
        <p className="text-base text-muted-foreground">Inga namn. Inga foton. Bara det som spelar roll.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/profil" className={primaryButton}>
            Skapa profil
          </Link>
          <Link to="/foretag" className={secondaryButton}>
            För företag
          </Link>
        </div>
      </section>
    );
  }

  const offset = leaving === "like" ? 600 : leaving === "pass" ? -600 : drag.x;
  const hint = offset > 40 ? "like" : offset < -40 ? "pass" : null;

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    start.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ x: 0, active: true });
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (start.current === null) return;
    setDrag({ x: e.clientX - start.current, active: true });
  };
  const onPointerUp = () => {
    if (start.current === null) return;
    start.current = null;
    if (drag.x > THRESHOLD) decide("like");
    else if (drag.x < -THRESHOLD) decide("pass");
    else setDrag({ x: 0, active: false });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-foreground">Dina 8 förslag</h1>
          <p className="text-base text-muted-foreground">
            {profile.role === "adept" ? "Mentorer" : "Unga"} som liknar dig eller dina ambitioner. Swipa höger för ja, vänster för nej.
          </p>
        </div>
        {!done && (
          <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
            {Math.min(index + 1, suggestions.length)} av {suggestions.length}
          </p>
        )}
      </header>

      <div className="h-1 w-full overflow-hidden rounded-full bg-secondary" aria-hidden>
        <div className="h-full bg-primary transition-all" style={{ width: `${(index / Math.max(1, suggestions.length)) * 100}%` }} />
      </div>

      {current && (
        <>
          <div className="relative">
            <div
              role="group"
              aria-label={`Förslag ${index + 1} av ${suggestions.length}`}
              className="swipe-card relative cursor-grab rounded-2xl border border-border bg-card p-6 shadow-sm active:cursor-grabbing sm:p-8"
              style={{
                transform: `translateX(${offset}px) rotate(${offset / 25}deg)`,
                transition: drag.active && !leaving ? "none" : "transform 220ms ease-out, opacity 220ms ease-out",
                opacity: leaving ? 0 : 1,
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              {hint && (
                <span
                  className={`absolute top-5 rounded-md border-2 px-3 py-1 text-sm font-semibold uppercase tracking-wide ${
                    hint === "like" ? "left-5 border-foreground text-foreground" : "right-5 border-muted-foreground text-muted-foreground"
                  }`}
                >
                  {hint === "like" ? "Ja" : "Nej"}
                </span>
              )}
              <ProfileCard profile={current.profile} score={current.score} reasons={current.reasons} />
              {current.safetyNote && <p className="mt-5 rounded-lg border border-border p-3 text-sm text-foreground">{current.safetyNote}</p>}
            </div>
          </div>

          <div className="flex justify-center gap-4">
            <button type="button" onClick={() => decide("pass")} className={`${secondaryButton} min-w-36`} aria-label="Nej tack (vänsterpil)">
              ✕ Nej tack
            </button>
            <button type="button" onClick={() => decide("like")} className={`${primaryButton} min-w-36`} aria-label="Ja, gärna (högerpil)">
              ✓ Ja, gärna
            </button>
          </div>
          <p className="text-center text-sm text-muted-foreground">Du kan också använda piltangenterna ← →</p>
        </>
      )}

      {done && (
        <section className="space-y-5 rounded-2xl border border-border bg-card p-8 text-center">
          <h2 className="text-2xl font-semibold text-foreground">
            {matches.length === 0 ? "Inga matchningar den här gången" : `Du fick ${matches.length} ${matches.length === 1 ? "matchning" : "matchningar"}`}
          </h2>
          <p className="text-base text-muted-foreground">
            Du sa ja till {Object.values(swipes).filter((s) => s === "like").length} av {suggestions.length}.{" "}
            {matches.length > 0 ? "De har också sagt ja till dig." : "Justera din profil eller prova igen."}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/matchningar" className={primaryButton}>
              Se mina matchningar
            </Link>
            <button type="button" className={secondaryButton} onClick={resetSwipes}>
              Swipa igen
            </button>
          </div>
        </section>
      )}

      {suggestions.length === 0 && (
        <p className="text-base text-muted-foreground">
          Inga förslag hittades. <Link to="/profil" className="underline">Uppdatera din profil</Link>.
        </p>
      )}
    </div>
  );
}
