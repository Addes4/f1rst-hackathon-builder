import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMentorStore } from "@/lib/mentor-store";

export const Route = createFileRoute("/bokning")({
  head: () => ({
    meta: [
      { title: "Smart bokning & fördelning – F1RST Mentor" },
      {
        name: "description",
        content: "Rättvis fördelning av mentortid, säkerhetsregler för minderåriga och automatisk omfördelning vid avbokning.",
      },
      { property: "og:title", content: "Smart bokning & fördelning – F1RST Mentor" },
      {
        property: "og:description",
        content: "Rättvis fördelning av mentortid, säkerhetsregler för minderåriga och automatisk omfördelning vid avbokning.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingSchedulePage,
});

function BookingSchedulePage() {
  const { bookings, mentors, mentees, cancelAndReallocateBooking } = useMentorStore();
  const [notice, setNotice] = useState<string | null>(null);

  const handleCancel = (bookingId: string) => {
    const msg = cancelAndReallocateBooking(bookingId);
    setNotice(msg);
  };

  return (
    <div className="space-y-8">
      <section className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
          Smart bokning och rättvis fördelning
        </h1>
        <p className="max-w-3xl text-lg text-muted-foreground">
          Optimerar mentorernas tid utan dubbelbokningar, skyddar minderåriga automatiskt och
          omfördelar tider direkt vid avbokning.
        </p>
      </section>

      {notice && (
        <p aria-live="polite" className="card-yellow rounded-2xl p-4 text-base font-bold text-foreground">
          {notice}
        </p>
      )}

      <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {bookings.map((slot) => {
          const mentor = mentors.find((m) => m.id === slot.mentorId);
          const mentee = mentees.find((b) => b.id === slot.menteeId);
          return (
            <article key={slot.id} className="card-blue rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-foreground/80">{slot.dateLabel}</p>
                  <h2 className="text-xl font-bold text-foreground">{slot.timeSlot}</h2>
                </div>
                <span className="rounded-lg bg-card px-2.5 py-1 text-xs font-bold text-foreground border border-border">
                  {slot.status === "omfördelad"
                    ? "Omfördelad"
                    : slot.status === "avbokad"
                      ? "Avbokad"
                      : "Bokad"}
                </span>
              </div>

              <p className="text-base text-foreground">
                <strong>{mentor?.anonymousCode}</strong> + <strong>{mentee?.anonymousCode}</strong>{" "}
                ({slot.format})
              </p>

              <div className="flex flex-wrap gap-1.5">
                {slot.safetyTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-card px-2.5 py-1 text-xs font-bold text-foreground border border-border"
                  >
                    {tag}
                  </span>
                ))}
                {slot.accessibilityTag && (
                  <span className="rounded-md bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground">
                    Anpassning: {slot.accessibilityTag}
                  </span>
                )}
              </div>

              {slot.status !== "avbokad" && (
                <button
                  type="button"
                  onClick={() => handleCancel(slot.id)}
                  className="rounded-xl border border-border bg-card px-4 py-2 text-sm font-bold text-foreground hover:bg-secondary"
                >
                  Simulera avbokning & omfördela
                </button>
              )}
            </article>
          );
        })}
      </section>

      <section className="card-mint rounded-2xl p-6 space-y-2">
        <h2 className="text-xl font-bold text-foreground">
          Inkludering, säkerhet och betalda möjligheter
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-base text-foreground">
          <li>Minderåriga under 18 år möter aldrig en mentor på tu man hand utan ledare eller grupp.</li>
          <li>Systemet förhindrar dubbelbokningar och omfördelar ledig mentortid vid avbokning.</li>
          <li>Anpassade mötesformat (t.ex. textning, skriftlig agenda) och prioritet för betalda praktikplatser och extrajobb.</li>
        </ul>
      </section>
    </div>
  );
}