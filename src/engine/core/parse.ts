// Tolkar fri text som "Vardagar efter 15 och lördagar" eller "Tisdagar 16–17, fyra tillfällen"
// till strukturerade tider. Deterministisk, så att samma text alltid ger samma resultat.
import type { Day, Mode, Session, Window } from "./types.ts";
import { ALL_DAYS, WEEKDAYS } from "./data.ts";

const BOTH: Mode[] = ["onsite", "digital"];

const DAY_PATTERNS: [RegExp, Day[]][] = [
  [/vardag/, WEEKDAYS],
  [/helg/, ["sat", "sun"]],
  [/måndag/, ["mon"]],
  [/tisdag/, ["tue"]],
  [/onsdag/, ["wed"]],
  [/torsdag/, ["thu"]],
  [/fredag/, ["fri"]],
  [/lördag/, ["sat"]],
  [/söndag/, ["sun"]],
];

const NUMBER_WORDS: Record<string, number> = {
  ett: 1, en: 1, två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10,
};

interface Part {
  days: Day[] | null;
  anyDay: boolean;
  evening: boolean;
  start: number | null;
  end: number | null;
  modes: Mode[] | null;
}

function parsePart(text: string): Part {
  const s = text.toLowerCase();
  const days = new Set<Day>();
  for (const [re, ds] of DAY_PATTERNS) if (re.test(s)) ds.forEach((d) => days.add(d));
  const anyDay = /valfri|alla dagar|när som helst/.test(s);
  const evening = /kväll/.test(s);
  let start: number | null = null;
  let end: number | null = null;
  const range = s.match(/(\d{1,2})(?:[.:]\d{2})?\s*(?:–|-|—|till)\s*(\d{1,2})/);
  const after = s.match(/efter\s*(?:kl\.?\s*)?(\d{1,2})/);
  const before = s.match(/före\s*(?:kl\.?\s*)?(\d{1,2})/);
  if (range) {
    start = Number(range[1]);
    end = Number(range[2]);
  } else if (after) {
    start = Number(after[1]);
    end = evening ? 22 : 21;
  } else if (before) {
    start = 8;
    end = Number(before[1]);
  } else if (evening) {
    start = 18;
    end = 22;
  } else if (/dagtid/.test(s)) {
    start = 9;
    end = 17;
  } else if (/förmiddag/.test(s)) {
    start = 8;
    end = 12;
  } else if (/eftermiddag/.test(s)) {
    start = 12;
    end = 17;
  }
  let modes: Mode[] | null = null;
  if (/digital/.test(s)) modes = /(på plats|plats)\s+(eller|och)\s+digital|(eller|och)\s+digital/.test(s) ? BOTH : ["digital"];
  else if (/på plats/.test(s)) modes = ["onsite"];
  return { days: days.size ? [...days] : null, anyDay, evening, start, end, modes };
}

const hasWhen = (p: Part) => p.days !== null || p.anyDay || p.evening || p.start !== null;

/** Antal tillfällen, t.ex. "fyra tillfällen" eller "3 tillfällen". */
export function parseSessionCount(text: string): number | null {
  const m = text.toLowerCase().match(/(?:^|[\s,(])(\d+|ett|en|två|tre|fyra|fem|sex|sju|åtta|nio|tio)\s+tillfäll/);
  if (!m || m[1] === undefined) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : (NUMBER_WORDS[m[1]] ?? null);
}

/** Tolkar när någon kan träffas. Faller tillbaka på alla dagar 08–21 om inget går att läsa. */
export function parseWindows(text: string): Window[] {
  const windows: Window[] = [];
  let globalModes: Mode[] | null = null;

  for (const segment of text.split(",")) {
    const rawParts = segment.split(/\s+och\s+/).map((p) => p.trim()).filter(Boolean);
    const parts = rawParts.map(parsePart);
    // "… och digitalt" = digitalt går också bra (båda formerna).
    const alsoDigital = parts.some((p, i) => i > 0 && !hasWhen(p) && p.modes !== null);
    const whenParts = parts.filter(hasWhen);
    if (whenParts.length === 0) {
      const modeOnly = parts.find((p) => p.modes !== null);
      if (modeOnly?.modes) globalModes = modeOnly.modes;
      continue;
    }
    whenParts.forEach((p, i) => {
      let { start, end } = p;
      if (start === null || end === null) {
        // "Onsdagar och torsdagar efter 16": dagen ärver tiden från nästa del. Sista delen utan tid = hela dagen.
        const next = whenParts.slice(i + 1).find((q) => q.start !== null && q.end !== null);
        start = next?.start ?? 8;
        end = next?.end ?? 20;
      }
      const days = p.days ?? ALL_DAYS;
      const modes = alsoDigital ? BOTH : (p.modes ?? null);
      windows.push({ days, start, end, modes: modes ?? [] });
    });
  }

  for (const w of windows) if (w.modes.length === 0) w.modes = globalModes ?? BOTH;
  if (windows.length === 0) windows.push({ days: ALL_DAYS, start: 8, end: 21, modes: globalModes ?? BOTH });
  return windows;
}

/** Gör om ett erbjudande i fri text till bokningsbara pass. */
export function parseOfferSessions(empId: string, text: string, hours: number, modes: Mode[]): Session[] {
  const windows = parseWindows(text);
  const w = windows[0] ?? { days: ALL_DAYS, start: 8, end: 21, modes };
  const count = parseSessionCount(text);
  const len = w.end - w.start;
  const flexible = /valfri|när som helst/i.test(text) || (count === null && (len <= 0 || len > hours || hours % len !== 0));
  const sessions: Session[] = [];
  if (flexible || len <= 0) {
    const days = [...new Set(windows.flatMap((x) => x.days))];
    for (let i = 0; i < hours; i++) {
      sessions.push({ id: `${empId}-${i + 1}`, days, start: w.start, end: w.end, hours: 1, modes, flexible: true });
    }
    return sessions;
  }
  let remaining = hours;
  let i = 0;
  const n = count ?? Math.max(1, Math.round(hours / len));
  while (remaining > 0) {
    const h = Math.min(len, remaining, i < n ? len : remaining);
    sessions.push({ id: `${empId}-${i + 1}`, days: w.days, start: w.start, end: w.end, hours: h, modes, flexible: false });
    remaining -= h;
    i++;
  }
  return sessions;
}
