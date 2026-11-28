import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  CalendarDays,
  ClipboardCheck,
  LayoutDashboard,
  Link2,
  MapPin,
  Menu,
  Network,
  RotateCcw,
  Route as RouteIcon,
  Shuffle,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { BridgeAvatar } from "./BridgeAvatar";
import { useBridge } from "@/lib/bridge/store";
import type { Role } from "@/lib/bridge/types";
import * as core from "@/engine/core";

const NAV: Record<Role, { to: string; label: string; icon: typeof LayoutDashboard }[]> = {
  adept: [
    { to: "/oversikt", label: "Översikt", icon: LayoutDashboard },
    { to: "/matchning", label: "Min matchning", icon: Link2 },
    { to: "/resa", label: "Min mentorskapsresa", icon: RouteIcon },
    { to: "/natverket", label: "Nätverket", icon: Network },
    { to: "/evenemang", label: "Evenemang", icon: MapPin },
    { to: "/bokningar", label: "Bokningar", icon: CalendarDays },
    { to: "/profil", label: "Min profil", icon: UserRound },
  ],
  mentor: [
    { to: "/oversikt", label: "Översikt", icon: LayoutDashboard },
    { to: "/matchning", label: "Min adept", icon: Link2 },
    { to: "/resa", label: "Mentorskapsresa", icon: RouteIcon },
    { to: "/natverket", label: "Nätverket", icon: Network },
    { to: "/evenemang", label: "Evenemang", icon: MapPin },
    { to: "/profil", label: "Min profil", icon: UserRound },
  ],
  initiativ: [
    { to: "/oversikt", label: "Översikt", icon: LayoutDashboard },
    { to: "/natverket", label: "Nätverket", icon: Network },
    { to: "/evenemang", label: "Evenemang", icon: MapPin },
    { to: "/bokningar", label: "Bokningar", icon: CalendarDays },
  ],
  admin: [
    { to: "/admin", label: "Översikt", icon: LayoutDashboard },
    { to: "/admin/matchning", label: "Matchningar", icon: Users },
    { to: "/admin/testcenter", label: "Testcenter", icon: ClipboardCheck },
    { to: "/admin/aterbud", label: "Återbud", icon: Shuffle },
    { to: "/natverket", label: "Nätverket", icon: Network },
    { to: "/evenemang", label: "Evenemang", icon: MapPin },
  ],
};

const ROLE_LABEL: Record<Role, string> = { adept: "Adept", mentor: "Mentor", initiativ: "Initiativ", admin: "Programansvarig" };

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-[Manrope] text-lg font-extrabold tracking-tight text-foreground ${className}`}>
      <svg viewBox="0 0 32 32" width={26} height={26} aria-hidden>
        <rect width={32} height={32} rx={8} fill="#173D32" />
        <circle cx={10} cy={20} r={3.2} fill="#D5ED9F" />
        <circle cx={22} cy={20} r={3.2} fill="#D5ED9F" />
        <path d="M10 20 Q16 8 22 20" stroke="#DDECE2" strokeWidth={2} fill="none" />
        <circle cx={16} cy={12.5} r={1.8} fill="#F8F9F6" />
      </svg>
      Meant2B
    </span>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path === "/") return <>{children}</>;
  return <Shell path={path}>{children}</Shell>;
}

function Shell({ path, children }: { path: string; children: ReactNode }) {
  const b = useBridge();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  // Direktlänk till programansvarigs sidor växlar rollen, så att menyn alltid stämmer.
  const switching = useRef(false);
  useEffect(() => {
    if (switching.current) {
      if (!path.startsWith("/admin") || b.role === "admin") switching.current = false;
      return;
    }
    if (b.hydrated && path.startsWith("/admin") && b.role !== "admin") b.set("role", "admin");
  }, [b.hydrated, path, b.role]);
  const me = b.role === "adept" ? b.person(b.adeptId) : b.role === "mentor" ? b.person(b.mentorId) : undefined;
  const ini = core.SEED.initiatives.find((i) => i.id === b.initiativeId);
  const myNotices = b.notices.filter((n) => n.to === (b.role === "adept" ? b.adeptId : b.role === "mentor" ? b.mentorId : b.role === "initiativ" ? b.initiativeId : "admin") || n.to === "alla");

  const switchRole = (r: Role) => {
    switching.current = true;
    b.set("role", r);
    setOpen(false);
    navigate({ to: r === "admin" ? "/admin" : "/oversikt" });
  };

  const sidebar = (
    <div className="flex h-full flex-col gap-6 p-5">
      <div className="flex items-center justify-between">
        <Link to="/" aria-label="Till startsidan">
          <Logo />
        </Link>
        <button type="button" className="lg:hidden" onClick={() => setOpen(false)} aria-label="Stäng menyn">
          <X size={20} />
        </button>
      </div>

      <div className="space-y-2 rounded-lg border border-border bg-muted/60 p-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Demoläge · roll</p>
        <div className="grid grid-cols-2 gap-1">
          {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={b.role === r}
              onClick={() => switchRole(r)}
              className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${b.role === r ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-card"}`}
            >
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
        {b.role === "adept" && (
          <select aria-label="Välj adept" className="w-full rounded-md border border-input bg-card px-2 py-1.5 text-xs" value={b.adeptId} onChange={(e) => b.set("adeptId", e.target.value)}>
            {b.adepts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.age}) · {a.anonId}
              </option>
            ))}
          </select>
        )}
        {b.role === "mentor" && (
          <select aria-label="Välj mentor" className="w-full rounded-md border border-input bg-card px-2 py-1.5 text-xs" value={b.mentorId} onChange={(e) => b.set("mentorId", e.target.value)}>
            {b.mentors.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.anonId}
              </option>
            ))}
          </select>
        )}
        {b.role === "initiativ" && (
          <select aria-label="Välj initiativ" className="w-full rounded-md border border-input bg-card px-2 py-1.5 text-xs" value={b.initiativeId} onChange={(e) => b.set("initiativeId", e.target.value)}>
            {core.SEED.initiatives.map((i) => (
              <option key={i.id} value={i.id}>
                {i.id} · {i.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <nav aria-label="Huvudmeny" className="flex flex-col gap-0.5">
        {NAV[b.role].map((item) => {
          const active = path === item.to || (item.to !== "/admin" && path.startsWith(item.to + "/"));
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-[14.5px] transition-colors ${
                active ? "bg-secondary font-semibold text-secondary-foreground" : "text-foreground hover:bg-muted"
              }`}
            >
              <Icon size={17} strokeWidth={1.8} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        {myNotices.length > 0 && (
          <div className="rounded-lg border border-border p-3">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Bell size={13} aria-hidden /> Notiser ({myNotices.length})
            </p>
            <ul className="max-h-32 space-y-1.5 overflow-y-auto text-xs text-muted-foreground">
              {myNotices.slice(0, 4).map((n) => (
                <li key={n.id}>{n.text}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex items-center gap-3 rounded-lg border border-border p-2.5">
          {me ? (
            <BridgeAvatar config={me.avatar} size={36} />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-xs font-bold text-secondary-foreground">
              {b.role === "initiativ" ? b.initiativeId : "PA"}
            </span>
          )}
          <div className="min-w-0 text-sm">
            <p className="truncate font-semibold">{me ? me.name : b.role === "initiativ" ? ini?.name : "Programansvarig"}</p>
            <p className="truncate text-xs text-muted-foreground">{ROLE_LABEL[b.role]}{me ? ` · ${me.anonId}` : ""}</p>
          </div>
        </div>
        <button
          type="button"
          className="flex w-full items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          onClick={() => {
            b.resetDemo();
            navigate({ to: "/oversikt" });
          }}
        >
          <RotateCcw size={12} aria-hidden /> Återställ demon
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#huvudinnehall" className="skip-link">
        Hoppa till huvudinnehåll
      </a>
      <aside className="sticky top-0 hidden h-screen border-r border-border bg-card lg:block">{sidebar}</aside>
      <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3 lg:hidden">
        <Logo />
        <button type="button" onClick={() => setOpen(true)} aria-label="Öppna menyn" className={`rounded-md p-1.5 hover:bg-muted`}>
          <Menu size={22} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/30" onClick={() => setOpen(false)} aria-hidden />
          <aside className="absolute left-0 top-0 h-full w-[280px] overflow-y-auto bg-card shadow-xl">{sidebar}</aside>
        </div>
      )}
      <main id="huvudinnehall" className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}
