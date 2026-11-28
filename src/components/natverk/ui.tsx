import type { ReactNode } from "react";
import { Avatar } from "@/components/natverk/Avatar";
import { avatarFor } from "@/lib/natverk/avatars";
import { headline } from "@/lib/natverk/match";
import type { MatchReason, Profile } from "@/lib/natverk/types";

export const inputClass =
  "w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-base font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-5 py-2.5 text-base font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-40";

export function FieldLabel({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function ChipToggle({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-secondary"
      }`}
    >
      {label}
    </button>
  );
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-full border border-border px-2.5 py-0.5 text-sm text-foreground">{children}</span>;
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-[15px] leading-relaxed text-foreground">{children}</dd>
    </div>
  );
}

/** Anonymt profilkort: ingen bild, inget namn, inga kontaktuppgifter. */
export function ProfileCard({
  profile,
  score,
  reasons,
  compact = false,
}: {
  profile: Profile;
  score?: number;
  reasons?: MatchReason[];
  compact?: boolean;
}) {
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Avatar preset={avatarFor(profile)} size={compact ? 52 : 64} />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {profile.role === "mentor" ? `Mentor${profile.employer ? ` · via ${profile.employer.toLowerCase()}` : ""}` : "Adept"} · anonym
              {profile.role === "mentor" && profile.verified ? " · verifierad" : ""}
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-foreground">{headline(profile)}</h2>
            <p className="mt-1 text-base text-muted-foreground">{profile.title}</p>
          </div>
        </div>
        {score !== undefined && (
          <div className="shrink-0 text-right">
            <p className="text-2xl font-semibold tabular-nums text-foreground">{score}%</p>
            <p className="text-xs text-muted-foreground">likhet</p>
          </div>
        )}
      </div>

      {reasons && reasons.length > 0 && (
        <div className="rounded-lg bg-muted p-3.5">
          <p className="text-sm font-medium text-foreground">Varför ni föreslås</p>
          <ul className="mt-1.5 space-y-1 text-sm text-foreground">
            {reasons.slice(0, compact ? 3 : 6).map((r) => (
              <li key={r.label} className="flex justify-between gap-3">
                <span>{r.label}</span>
                <span className="tabular-nums text-muted-foreground">+{r.points}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <dl className={`grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
        <Row label="Utbildning">
          {profile.program}, {profile.school}
        </Row>
        <Row label="Bakgrund">{profile.background}</Row>
        {!compact && <Row label="Mål och ambitioner">{profile.goals}</Row>}
        {!compact && <Row label="Erfarenhet">{profile.experience}</Row>}
        <Row label={profile.role === "mentor" ? "Erbjuder" : "Vill ha hjälp med"}>{profile.help.join(", ")}</Row>
        {!compact && (
          <Row label="Intressen">
            <span className="flex flex-wrap gap-1.5">
              {profile.interests.map((i) => (
                <Tag key={i}>{i}</Tag>
              ))}
            </span>
          </Row>
        )}
        {!compact && profile.tags.length > 0 && <Row label="Känner igen sig i">{profile.tags.join(", ")}</Row>}
        {!compact && (
          <Row label="Språk och möten">
            {profile.languages.join(", ")} · {profile.format.toLowerCase()} · {profile.city}
            {profile.role === "mentor" && profile.hoursPerMonth ? ` · ${profile.hoursPerMonth} h/mån` : ""}
          </Row>
        )}
      </dl>
    </div>
  );
}
