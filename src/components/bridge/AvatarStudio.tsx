import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Save, Shuffle } from "lucide-react";
import { AVATAR_OPTIONS, BridgeAvatar, DEFAULT_AVATAR, randomAvatar, type AvatarKey } from "./BridgeAvatar";
import { btn } from "./ui";
import type { AvatarConfig } from "@/lib/bridge/types";

const LABELS: Record<AvatarKey, string> = {
  shape: "Grundform",
  palette: "Färgkombination",
  expression: "Uttryck",
  pattern: "Mönster",
  background: "Bakgrund",
  detail: "Dekorativ detalj",
  accessory: "Accessoar",
  style: "Stil",
};

export function AvatarStudio({ initial, onSave }: { initial: AvatarConfig; onSave: (c: AvatarConfig) => void }) {
  const [cfg, setCfg] = useState<AvatarConfig>(initial);
  const [saved, setSaved] = useState(false);
  const step = (k: AvatarKey, d: number) => {
    const n = AVATAR_OPTIONS[k].length;
    setCfg((c) => ({ ...c, [k]: (c[k] + d + n) % n }));
    setSaved(false);
  };
  const combos = (Object.keys(AVATAR_OPTIONS) as AvatarKey[]).reduce((a, k) => a * AVATAR_OPTIONS[k].length, 1);

  return (
    <div className="grid gap-6 md:grid-cols-[260px_1fr]">
      <div className="space-y-4">
        <div className="flex aspect-square items-center justify-center rounded-xl border border-border bg-card">
          <BridgeAvatar config={cfg} size={200} label="Förhandsvisning av din avatar" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.secondary} onClick={() => { setCfg(randomAvatar()); setSaved(false); }}><Shuffle size={15} aria-hidden /> Slumpa</button>
          <button type="button" className={btn.secondary} onClick={() => { setCfg(DEFAULT_AVATAR); setSaved(false); }}><RotateCcw size={15} aria-hidden /> Återställ</button>
          <button type="button" className={btn.primary} onClick={() => { onSave(cfg); setSaved(true); }}><Save size={15} aria-hidden /> Spara avatar</button>
        </div>
        {saved && <p className="text-sm text-[var(--status-pass)]" role="status">Avataren är sparad. Du kan ändra den när som helst.</p>}
        <p className="text-xs text-muted-foreground">
          {combos.toLocaleString("sv-SE")} kombinationer. Foton och selfies kan inte laddas upp. Avataren visas först efter en bekräftad matchning och
          används aldrig i matchningen.
        </p>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {(Object.keys(AVATAR_OPTIONS) as AvatarKey[]).map((k) => (
          <li key={k} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{LABELS[k]}</p>
              <p className="truncate text-sm font-medium">{AVATAR_OPTIONS[k][cfg[k]]}</p>
            </div>
            <div className="flex gap-1">
              <button type="button" className="rounded-md border border-border p-1.5 hover:bg-muted" aria-label={`Föregående ${LABELS[k].toLowerCase()}`} onClick={() => step(k, -1)}><ChevronLeft size={15} /></button>
              <button type="button" className="rounded-md border border-border p-1.5 hover:bg-muted" aria-label={`Nästa ${LABELS[k].toLowerCase()}`} onClick={() => step(k, 1)}><ChevronRight size={15} /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
