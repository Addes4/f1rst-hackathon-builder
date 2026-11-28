import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MEETING_TYPES, type FormatOption, type MeetingType } from "@/engine";
import { useKontaktbanken } from "@/lib/kontaktbanken-store";

export const Route = createFileRoute("/erbjud-tid")({
  head: () => ({
    meta: [
      { title: "Erbjud tid – Kontaktbanken" },
      {
        name: "description",
        content: "Formulär för medarbetare att erbjuda tid till unga via Kontaktbanken.",
      },
      { property: "og:title", content: "Erbjud tid – Kontaktbanken" },
      {
        property: "og:description",
        content: "Formulär för medarbetare att erbjuda tid till unga via Kontaktbanken.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OfferTimePage,
});

function OfferTimePage() {
  const { addEmployeeOffer } = useKontaktbanken();
  const [companyAndRole, setCompanyAndRole] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<MeetingType[]>(["Intervjuträning"]);
  const [hours, setHours] = useState("2");
  const [availability, setAvailability] = useState("");
  const [format, setFormat] = useState<FormatOption>("På plats eller digitalt");
  const [maxGroupSize, setMaxGroupSize] = useState("4");
  const [hasVenue, setHasVenue] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const toggleType = (type: MeetingType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

    const parsedHours = Number(hours);
    const parsedGroup = Number(maxGroupSize);

    if (!companyAndRole.trim()) {
      setError("Ange bolag och roll (eller förnamn och roll).");
      return;
    }
    if (selectedTypes.length === 0) {
      setError("Välj minst en typ av möte.");
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours < 1 || parsedHours > 40) {
      setError("Ange antal timmar per månad mellan 1 och 40.");
      return;
    }
    if (!availability.trim()) {
      setError("Ange vilka veckodagar och tider du kan träffas.");
      return;
    }
    if (!Number.isFinite(parsedGroup) || parsedGroup < 1 || parsedGroup > 30) {
      setError("Ange max gruppstorlek mellan 1 och 30.");
      return;
    }

    const created = addEmployeeOffer({
      companyAndRole: companyAndRole.trim(),
      offers: selectedTypes,
      offersDescription: selectedTypes.join(", "),
      hours: parsedHours,
      availability: availability.trim(),
      format,
      maxGroupSize: parsedGroup,
      hasVenue,
    });

    setSavedMessage(
      `Ditt erbjudande sparades som ${created.id} (${created.hours} h/månad) och syns nu under Fördelning.`,
    );
    setCompanyAndRole("");
    setAvailability("");
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">Erbjud tid</h1>
        <p className="text-lg text-muted-foreground">
          För medarbetare. Ange vad du vill erbjuda under månaden. Privata kontaktuppgifter samlas
          aldrig in eller delas med unga.
        </p>
      </section>

      <form onSubmit={handleSubmit} noValidate className="card-mint rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <label htmlFor="emp-role" className="block text-base font-bold text-foreground">
            Namn och roll
          </label>
          <input
            id="emp-role"
            type="text"
            value={companyAndRole}
            onChange={(e) => setCompanyAndRole(e.target.value)}
            placeholder="Till exempel: Bank, rekryterare"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          />
        </div>

        <fieldset className="space-y-2.5">
          <legend className="text-base font-bold text-foreground">Typ av möte</legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {MEETING_TYPES.map((type) => {
              const checked = selectedTypes.includes(type);
              return (
                <label
                  key={type}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-base text-foreground"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleType(type)}
                    className="h-5 w-5 accent-primary"
                  />
                  <span>{type}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="emp-hours" className="block text-base font-bold text-foreground">
              Timmar per månad
            </label>
            <input
              id="emp-hours"
              type="number"
              min={1}
              max={40}
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="emp-group" className="block text-base font-bold text-foreground">
              Max gruppstorlek
            </label>
            <input
              id="emp-group"
              type="number"
              min={1}
              max={30}
              value={maxGroupSize}
              onChange={(e) => setMaxGroupSize(e.target.value)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="emp-availability" className="block text-base font-bold text-foreground">
            Veckodagar och tider
          </label>
          <input
            id="emp-availability"
            type="text"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            placeholder="Till exempel: Tisdagar 16–17, fyra tillfällen"
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="emp-format" className="block text-base font-bold text-foreground">
              På plats och/eller digitalt
            </label>
            <select
              id="emp-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as FormatOption)}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            >
              <option value="På plats">På plats</option>
              <option value="Digitalt">Digitalt</option>
              <option value="På plats eller digitalt">På plats eller digitalt</option>
            </select>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-base font-bold text-foreground">Tillgänglig lokal</legend>
            <div className="flex gap-4 pt-1.5">
              <label className="flex cursor-pointer items-center gap-2 text-base text-foreground">
                <input
                  type="radio"
                  name="hasVenue"
                  checked={hasVenue}
                  onChange={() => setHasVenue(true)}
                  className="h-5 w-5 accent-primary"
                />
                <span>Ja</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-base text-foreground">
                <input
                  type="radio"
                  name="hasVenue"
                  checked={!hasVenue}
                  onChange={() => setHasVenue(false)}
                  className="h-5 w-5 accent-primary"
                />
                <span>Nej</span>
              </label>
            </div>
          </fieldset>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-card p-4 text-base font-bold text-destructive border border-destructive">
            {error}
          </p>
        )}
        {savedMessage && (
          <p aria-live="polite" className="rounded-xl bg-card p-4 text-base font-bold text-foreground border border-border">
            {savedMessage}
          </p>
        )}

        <button
          type="submit"
          className="rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Spara erbjudande
        </button>
      </form>
    </div>
  );
}