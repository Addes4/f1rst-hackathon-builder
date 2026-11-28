// Personlig mentorskapsresa: tre möten byggda enbart av det som står i parets profiler.
// Regelbaserad planmotor i demoläget. Den hittar inte på erfarenheter, och den deltar aldrig i själva samtalet.
import { explain, meetingMinutes } from "./match";
import type { Feedback, MentorshipPlan, Person, PlanMeeting, Weights } from "./types";

const lc = (s: string | undefined) => (s ?? "").replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase());

function agenda(minutes: number, parts: [string, number][], pause: boolean): { label: string; minutes: number }[] {
  const items = parts.map(([label, share]) => ({ label, minutes: Math.round(minutes * share) }));
  if (pause) items.splice(Math.floor(items.length / 2), 0, { label: "Paus", minutes: 10 });
  return items;
}

export function buildPlan(adept: Person, mentor: Person, w: Weights, feedback: Feedback[] = []): MentorshipPlan {
  const ex = explain(adept, mentor, w);
  const minutes = meetingMinutes(adept);
  const pause = adept.access.includes("Pauser under mötet") && minutes >= 90;
  const effective = pause ? minutes - 10 : minutes;
  const si = ex.sharedInterests;
  const comp = ex.complements;
  const amb = ex.sharedAmbitions;
  const field = mentor.industry?.toLowerCase() ?? "branschen";
  const paid = !!adept.needsPaidJob;
  const id = (m: number, k: string) => `${adept.id}-${mentor.id}-${m}-${k}`;

  const m1: PlanMeeting = {
    index: 1,
    title: si.length ? `Hitta gemensam grund: ${si[0]}${si[1] ? ` och ${si[1]}` : ""}` : "Hitta gemensam grund",
    goal: "Skapa en naturlig relation och förstå varandras ambitioner.",
    minutes,
    agenda: agenda(effective, [["Presentation av era bakgrunder", 0.25], ["Gemensamma intressen", 0.2], [`Mentorns väg in i ${field}`, 0.25], ["Adeptens mål för mentorskapet", 0.2], ["Nästa steg", 0.1]], pause),
    topics: [
      { id: id(1, "a"), text: `Era bakgrunder: ${lc(adept.education)} och ${lc(mentor.journey ?? mentor.education)}` },
      ...(si.length ? [{ id: id(1, "b"), text: `Varför ni båda dras till ${si.slice(0, 2).join(" och ")}` }] : []),
      { id: id(1, "c"), text: `Hur mentorn blev ${lc(mentor.currentRole)}` },
      { id: id(1, "d"), text: `Adeptens mål: ${lc(adept.careerGoals)}` },
    ],
    questions: [
      ...(si[0] ? [`Vad fick dig att intressera dig för ${si[0]}?`] : []),
      `Vad motiverade dig att börja arbeta som ${lc(mentor.currentRole)}?`,
      `Hur kombinerar du ${si.find((s) => /träning|löpning|padel|fotboll|basket|gym/.test(s)) ?? "dina intressen"} med arbetslivet?`,
      `Vad hoppas adepten få ut av mentorskapet? (${lc(adept.hopes)})`,
    ],
    alternatives: [
      { id: id(1, "x1"), text: `Vad önskar mentorn att någon hade berättat för hen vid ${adept.age} års ålder?` },
      ...(mentor.motivation ? [{ id: id(1, "x2"), text: `Mentorns motivation: "${mentor.motivation}" – hur märktes det i början av karriären?` }] : []),
    ],
    preparation: ["Skriv ner tre saker du vill att den andra ska veta om dig.", ...(adept.access.includes("Agendan i förväg") || adept.access.includes("Textbaserade förberedelser") ? ["Agendan och frågorna delas skriftligt två dagar före mötet."] : [])],
    tasks: [`Adepten formulerar sitt viktigaste mål på en mening: ${lc(adept.careerGoals)}.`],
    outcome: "Ni känner varandra och har ett gemensamt formulerat mål.",
  };

  const m2: PlanMeeting = {
    index: 2,
    title: paid ? "Från sökande till anställd" : `Från ambition till kompetens${amb[0] ? ` inom ${amb[0]}` : ""}`,
    goal: paid ? "Göra adepten redo att söka och få ett betalt jobb inom kort." : "Förstå vilka erfarenheter och kompetenser adeptens framtida karriär kräver.",
    minutes,
    agenda: agenda(effective, paid ? [["Gå igenom cv:t tillsammans", 0.3], ["Intervjuträning", 0.35], ["Var finns jobben?", 0.25], ["Nästa steg", 0.1]] : [["Kompetenser som krävs", 0.3], ["Mentorns erfarenheter och projekt", 0.25], ["Adeptens utvecklingsområden", 0.25], ["Förberedelse inför intervjuer", 0.2]], pause),
    topics: paid
      ? [
          { id: id(2, "a"), text: "Cv och personligt brev: lyft fram tidigare jobb och ansvar" },
          { id: id(2, "b"), text: `Intervjuträning med frågor som ${lc(mentor.currentRole)} själv brukar ställa` },
          { id: id(2, "c"), text: "Vilka arbetsgivare anställer unga just nu enligt mentorns erfarenhet" },
        ]
      : [
          { id: id(2, "a"), text: `Kompetenser som krävs inom ${amb[0] ?? field}` },
          ...comp.slice(0, 2).map((c, i) => ({ id: id(2, `c${i}`), text: `${c}: hur mentorn lärde sig det` })),
          ...(adept.devAreas ? [{ id: id(2, "d"), text: `Adeptens utvecklingsområde: ${lc(adept.devAreas)}` }] : []),
          ...(adept.interests.includes("AI") || mentor.interests.includes("AI") ? [{ id: id(2, "e"), text: `Hur AI påverkar ${field}` }] : []),
        ],
    questions: paid
      ? ["Vad gör att du kallar någon till intervju?", "Hur förklarar man ett glapp i cv:t?", "Vilka extrajobb leder vidare?"]
      : [
          ...(adept.interests.includes("AI") || mentor.interests.includes("AI") ? ["Hur använder du AI i ditt arbete?"] : []),
          `Vilka erfarenheter värdesätts mest inom ${field}?`,
          "Hur hade du utvecklat dina kompetenser om du var student igen?",
          `Vilka projekt kan hjälpa adepten med ${lc(adept.devAreas) || "sina mål"}?`,
        ],
    alternatives: [
      { id: id(2, "x1"), text: "Vilka misstag hade mentorn undvikit om karriären började i dag?" },
      ...(si[0] && amb[0] ? [{ id: id(2, "x2"), text: `Hur kan man kombinera ${si[0]} med ${amb[0]}?` }] : []),
    ],
    preparation: [paid ? "Ta med ditt nuvarande cv." : "Välj ett projekt eller en erfarenhet du vill få feedback på."],
    tasks: [paid ? "Uppdatera cv:t och skicka tre ansökningar före nästa möte." : `Lista tre kompetenser att utveckla inom ${amb[0] ?? field}.`],
    outcome: paid ? "Ett färdigt cv och träning inför riktiga intervjuer." : "En tydlig bild av vilka kompetenser som behövs och hur de byggs.",
  };

  const m3: PlanMeeting = {
    index: 3,
    title: "Öppna dörrar till arbetslivet",
    goal: "Skapa en konkret handlingsplan för de kommande sex månaderna.",
    minutes,
    agenda: agenda(effective, [["Konkreta möjligheter", 0.3], ["Bygga nätverk", 0.25], ["Handlingsplan för sex månader", 0.35], ["Hur ni fortsätter", 0.1]], pause),
    topics: [
      { id: id(3, "a"), text: paid ? "Betalda praktikplatser och extrajobb i Nätverket" : `Praktikplatser och företag inom ${amb[0] ?? field}` },
      { id: id(3, "b"), text: `Vilka yrkespersoner adepten bör kontakta${mentor.help.includes("Branschkontakter") ? " (mentorn kan förmedla kontakter)" : ""}` },
      { id: id(3, "c"), text: `Handlingsplan mot målet: ${lc(adept.careerGoals)}` },
    ],
    questions: ["Vilka tre steg tar adepten den närmaste månaden?", "Vem i mentorns nätverk vore bra att prata med?", "Hur följer ni upp planen?"],
    alternatives: [
      { id: id(3, "x1"), text: "Vilka erfarenheter skulle hjälpa adepten mest under det kommande året?" },
      ...(si[0] ? [{ id: id(3, "x2"), text: `Hur har ${si[0]} påverkat er personliga utveckling?` }] : []),
    ],
    preparation: ["Skriv ett utkast till din handlingsplan."],
    tasks: ["Boka en aktivitet i Nätverket, till exempel intervjuträning eller ett studiebesök."],
    outcome: "En handlingsplan med datum och minst en ny kontakt.",
  };

  const meetings = [m1, m2, m3];
  // Feedback påverkar kommande möten: önskemål läggs först, låg relevans ger fler alternativa ämnen.
  for (const f of feedback) {
    const next = meetings[f.meeting];
    if (!next) continue;
    if (f.nextWish.trim()) next.topics.unshift({ id: `${adept.id}-${mentor.id}-fb-${f.meeting}`, text: `Önskat efter förra mötet: ${f.nextWish.trim()}` });
    if (f.relevance <= 2) next.alternatives.unshift({ id: `${adept.id}-${mentor.id}-fbalt-${f.meeting}`, text: "Välj fritt bland era egna ämnen. Förra mötets ämnen kändes mindre relevanta." });
  }

  const notes: string[] = [];
  if (minutes === 60) notes.push("Mötena är 60 minuter enligt adeptens önskemål.");
  if (pause) notes.push("Varje möte har en paus.");
  if (adept.access.includes("Textbaserade förberedelser")) notes.push("Förberedelser skickas skriftligt.");
  if (paid) notes.push("Planen prioriterar betalt jobb: cv, intervjuträning och konkreta jobbsökaraktiviteter.");

  return { pairKey: `${adept.id}:${mentor.id}`, source: "regelbaserad", meetings, notes };
}
