import { Link, createFileRoute } from "@tanstack/react-router";
import { Panel, PageHeader, btn } from "@/components/bridge/ui";
import { useBridge } from "@/lib/bridge/store";

export const Route = createFileRoute("/bokningar")({
  head: () => ({ meta: [{ title: "Bokningar – Meant2B" }] }),
  component: Bookings,
});

function Bookings() {
  const b = useBridge();
  if (!b.hydrated) return null;

  if (b.role === "initiativ") {
    const { result } = b.official;
    const mine = result.bookings.filter((x) => x.initiativeId === b.initiativeId);
    const extra = b.networkBookings.filter((x) => x.initiativeId === b.initiativeId);
    return (
      <div className="space-y-6">
        <PageHeader eyebrow={`Initiativ · ${b.initiativeId}`} title="Bokningar" />
        <Panel title="Från månadens fördelning">
          <ul className="divide-y divide-border text-sm">
            {mine.map((x) => <li key={x.id} className="flex justify-between py-2.5"><span>{x.employeeId} · {x.timeLabel}</span><span className="tabular-nums">{x.hours} h</span></li>)}
            {mine.length === 0 && <li className="py-2 text-muted-foreground">Inga bokningar.</li>}
          </ul>
        </Panel>
        <Panel title="Bokade i Nätverket">
          <ul className="divide-y divide-border text-sm">
            {extra.map((x) => <li key={x.id} className="flex justify-between py-2.5"><span>{x.employeeId} · {x.participants} deltagare</span><span className="tabular-nums">{x.hours} h</span></li>)}
            {extra.length === 0 && <li className="py-2 text-muted-foreground">Inga ännu. <Link to="/natverket" className="underline">Boka i Nätverket</Link>.</li>}
          </ul>
        </Panel>
      </div>
    );
  }

  const meId = b.role === "adept" ? b.adeptId : b.mentorId;
  const m = b.matchFor(meId);
  const me = b.person(meId);
  const adeptId = me?.role === "adept" ? meId : m?.other.id;
  const mentorId = me?.role === "mentor" ? meId : m?.other.id;
  const plan = adeptId && mentorId && b.mutual(adeptId, mentorId) ? b.planFor(adeptId, mentorId) : null;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Bokningar" title="Dina möten och aktiviteter" />
      <Panel title="Mentorskapsmöten">
        {plan ? (
          <ul className="divide-y divide-border text-sm">
            {plan.meetings.map((mt, i) => (
              <li key={mt.index} className="flex flex-wrap justify-between gap-2 py-2.5">
                <span>Möte {mt.index}: {mt.title}</span>
                <span className="text-muted-foreground">Vecka {i * 2 + 1} · {m?.ex.times[0]}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Mötena bokas när matchningen är bekräftad. <Link to="/matchning" className="underline">Till matchningen</Link></p>
        )}
      </Panel>
      <Panel title="Nätverksaktiviteter">
        <p className="text-sm text-muted-foreground">Kortare aktiviteter bokas via ett initiativ för unga under 18 och via Nätverket för övriga.</p>
        <Link to="/natverket" className={`${btn.secondary} mt-3`}>Till Nätverket</Link>
      </Panel>
    </div>
  );
}
