import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { MEETING_TYPES, type MeetingType } from "@/engine";
import { useKontaktbanken } from "@/lib/kontaktbanken-store";

export const Route = createFileRoute("/boka")({
  head: () => ({
    meta: [
      { title: "Boka – Kontaktbanken" },
      {
        name: "description",
        content: "Boka tid med medarbetare för unga och initiativ enligt säkerhetsreglerna.",
      },
      { property: "og:title", content: "Boka – Kontaktbanken" },
      {
        property: "og:description",
        content: "Boka tid med medarbetare för unga och initiativ enligt säkerhetsreglerna.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingPage,
});

function BookingPage() {
  const { addInitiativeRequest } = useKontaktbanken();
  const [ageInput, setAgeInput] = useState("");
  const [name, setName] = useState("");
  const [selectedNeeds, setSelectedNeeds] = useState<MeetingType[]>(["Intervjuträning"]);
  const [availability, setAvailability] = useState("");
  const [youthCount, setYouthCount] = useState("1");
  const [ageRange, setAgeRange] = useState("");
  const [requestedHours, setRequestedHours] = useState("2");
  const [receivedTimeLastMonth, setReceivedTimeLastMonth] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const parsedAge = ageInput.trim() === "" ? null : Number(ageInput);
  const isValidAge = parsedAge !== null && Number.isFinite(parsedAge) && parsedAge >= 10 && parsedAge <= 30;
  const isUnder18 = isValidAge && parsedAge < 18;
  const is18OrOlder = isValidAge && parsedAge >= 18;

  const toggleNeed = (need: MeetingType) => {
    setSelectedNeeds((prev) =>
      prev.includes(need) ? prev.filter((n) => n !== need) : [...prev, need],
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedMessage(null);

    if (!isValidAge || parsedAge === null) {
      setError("Ange en giltig ålder mellan 10 och 30 år.");
      return;
    }
    if (!name.trim()) {
      setError(isUnder18 ? "Ange namn på initiativet eller föreningen." : "Ange vad bokningen gäller.");
      return;
    }
    if (selectedNeeds.length === 0) {
      setError("Välj minst ett behov.");
      return;
    }
    if (!availability.trim()) {
      setError("Ange när ni kan träffas.");
      return;
    }
    const parsedCount = Number(youthCount);
    const parsedHours = Number(requestedHours);
    if (!Number.isFinite(parsedCount) || parsedCount < 1 || parsedCount > 50) {
      setError("Ange antal unga mellan 1 och 50.");
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours < 1 || parsedHours > 20) {
      setError("Ange önskade timmar mellan 1 och 20.");
      return;
    }

    const created = addInitiativeRequest({
      name: name.trim(),
      ageRange: ageRange.trim() || `${parsedAge} år`,
      minAge: parsedAge,
      youthCount: parsedCount,
      needs: selectedNeeds,
      needsDescription: selectedNeeds.join(", "),
      availability: availability.trim(),
      requestedHours: parsedHours,
      receivedTimeLastMonth,
      bookedBy: isUnder18 ? "Initiativ" : "Ung själv (18+)",
    });

    setSavedMessage(
      `Bokningsönskemålet sparades som ${created.id} och syns nu under Fördelning.`,
    );
    setName("");
    setAvailability("");
    setAgeRange("");
  };

  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">Boka tid</h1>
        <p className="text-lg text-muted-foreground">
          För unga och initiativ. Privata kontaktuppgifter delas aldrig mellan medarbetare och unga.
        </p>
      </section>

      <section className="card-yellow rounded-2xl p-6 space-y-3">
        <label htmlFor="ung-alder" className="block text-xl font-bold text-foreground">
          Hur gammal är den unga?
        </label>
        <input
          id="ung-alder"
          type="number"
          min={10}
          max={30}
          value={ageInput}
          onChange={(e) => setAgeInput(e.target.value)}
          placeholder="Skriv ålder i år, till exempel 16 eller 19"
          className="w-full max-w-sm rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
        />

        {isUnder18 && (
          <div role="status" className="rounded-xl bg-card p-4 border border-border space-y-1">
            <p className="text-base font-bold text-foreground">
              Under 18 år: ett initiativ måste boka
            </p>
            <p className="text-base text-foreground">
              För den som är under 18 år bokar ett initiativ, till exempel en förening, och mötet
              sker i grupp eller med en ledare från initiativet på plats. Fyll i initiativformuläret
              nedan.
            </p>
          </div>
        )}

        {is18OrOlder && (
          <div role="status" className="rounded-xl bg-card p-4 border border-border space-y-1">
            <p className="text-base font-bold text-foreground">
              Från 18 år: den unga bokar själv
            </p>
            <p className="text-base text-foreground">
              Du har fyllt 18 år och kan skicka in din bokning själv nedan. Mentorskap på tu man
              hand är tillgängligt från 18 år.
            </p>
          </div>
        )}
      </section>

      {isValidAge && (
        <form onSubmit={handleSubmit} noValidate className="card-blue rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-2xl font-bold text-foreground">
            {isUnder18 ? "Initiativformulär (under 18 år)" : "Bokningsformulär (från 18 år)"}
          </h2>

          <div className="space-y-2">
            <label htmlFor="boka-namn" className="block text-base font-bold text-foreground">
              {isUnder18 ? "Initiativ eller förening" : "Vad bokningen gäller"}
            </label>
            <input
              id="boka-namn"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                isUnder18 ? "Till exempel: Läxhjälpsförening" : "Till exempel: Första jobbet inom ekonomi"
              }
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-base font-bold text-foreground">Behov</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {MEETING_TYPES.map((type) => (
                <label
                  key={type}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-base text-foreground"
                >
                  <input
                    type="checkbox"
                    checked={selectedNeeds.includes(type)}
                    onChange={() => toggleNeed(type)}
                    className="h-5 w-5 accent-primary"
                  />
                  <span>{type}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor="boka-nar" className="block text-base font-bold text-foreground">
              När man kan träffas
            </label>
            <input
              id="boka-nar"
              type="text"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              placeholder="Till exempel: Vardagar efter 16 och digitalt"
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div className="space-y-2">
              <label htmlFor="boka-antal" className="block text-base font-bold text-foreground">
                Antal unga
              </label>
              <input
                id="boka-antal"
                type="number"
                min={1}
                max={50}
                value={youthCount}
                onChange={(e) => setYouthCount(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="boka-spann" className="block text-base font-bold text-foreground">
                Åldersspann
              </label>
              <input
                id="boka-spann"
                type="text"
                value={ageRange}
                onChange={(e) => setAgeRange(e.target.value)}
                placeholder={isUnder18 ? "13–16 år" : `${parsedAge} år`}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="boka-timmar" className="block text-base font-bold text-foreground">
                Önskade timmar
              </label>
              <input
                id="boka-timmar"
                type="number"
                min={1}
                max={20}
                value={requestedHours}
                onChange={(e) => setRequestedHours(e.target.value)}
                className="w-full rounded-xl border border-input bg-card px-4 py-3 text-base text-foreground"
              />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-base font-bold text-foreground">
              Fick tid förra månaden?
            </legend>
            <div className="flex gap-5 pt-1">
              <label className="flex cursor-pointer items-center gap-2 text-base text-foreground">
                <input
                  type="radio"
                  name="lastMonth"
                  checked={receivedTimeLastMonth}
                  onChange={() => setReceivedTimeLastMonth(true)}
                  className="h-5 w-5 accent-primary"
                />
                <span>Ja</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-base text-foreground">
                <input
                  type="radio"
                  name="lastMonth"
                  checked={!receivedTimeLastMonth}
                  onChange={() => setReceivedTimeLastMonth(false)}
                  className="h-5 w-5 accent-primary"
                />
                <span>Nej</span>
              </label>
            </div>
          </fieldset>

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
            Skicka bokningsönskemål
          </button>
        </form>
      )}
    </div>
  );
}