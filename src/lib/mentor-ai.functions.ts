import { createServerFn } from "@tanstack/react-start";
import { generateResponse } from "@lovable.dev/ai-gateway";
import type { MeetingPlan, MenteeProfile, MentorProfile } from "./mentor-types";

function extractOutputText(response: unknown): string {
  const r = response as {
    output_text?: string;
    output?: Array<{ content?: Array<{ text?: string }> }>;
  };
  if (typeof r.output_text === "string" && r.output_text.trim()) {
    return r.output_text;
  }
  const parts: string[] = [];
  for (const item of r.output ?? []) {
    for (const c of item.content ?? []) {
      if (typeof c.text === "string") parts.push(c.text);
    }
  }
  return parts.join("\n").trim();
}

export const generateAiMatchFn = createServerFn({ method: "POST" })
  .inputValidator((data: { mentor: MentorProfile; mentee: MenteeProfile }) => data)
  .handler(async ({ data }) => {
    const { mentor, mentee } = data;
    const prompt = `Analysera dessa två ANONYMA profiler för F1RST:s mentorskapsprogram på svenska.
Använd aldrig riktiga namn, bara koderna ${mentor.anonymousCode} och ${mentee.anonymousCode}.

${mentor.anonymousCode}:
- Personlighet: ${mentor.personality}
- Utbildning/erfarenhet: ${mentor.educationAndExperience}
- Intressen: ${mentor.interests.join(", ")}
- Styrkor: ${mentor.strengths}
- Mål med mentorskapet: ${mentor.mentorshipGoal}
- Kan tipsa om betalda jobb/praktik: ${mentor.offersPaidOpportunities ? "Ja" : "Nej"}

${mentee.anonymousCode}:
- Personlighet: ${mentee.personality}
- Utbildning/erfarenhet: ${mentee.educationAndExperience}
- Ambitioner: ${mentee.ambitionsAndCareer}
- Intressen: ${mentee.interests.join(", ")}
- Utvecklingsområden: ${mentee.developmentAreas}
- Mål: ${mentee.mentorshipGoal}
- Behöver betalt jobb/praktik nu: ${mentee.needsPaidWorkNow ? "Ja" : "Nej"}

Svara ENDAST med giltig JSON med exakt fälten:
{"compatibilityScore": number (60-99), "whyTheyMatch": string (2-3 meningar på svenska), "sharedThemes": string[] (3-4 korta nyckelord)}`;

    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      input: [{ role: "user", content: prompt }],
    });

    const text = extractOutputText(res);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Kunde inte tolka AI-svaret för matchningen.");
    }
    return JSON.parse(jsonMatch[0]) as {
      compatibilityScore: number;
      whyTheyMatch: string;
      sharedThemes: string[];
    };
  });

export const generateMentorshipProgramFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { mentor: MentorProfile; mentee: MenteeProfile; feedbackNote?: string }) => data,
  )
  .handler(async ({ data }) => {
    const { mentor, mentee, feedbackNote } = data;
    const prompt = `Skapa ett personligt 3-mötes mentorskapsprogram på svenska för ${mentor.anonymousCode} och ${mentee.anonymousCode}.
Mentor: ${mentor.educationAndExperience}. Intressen: ${mentor.interests.join(", ")}. Styrkor: ${mentor.strengths}.
Adept: ${mentee.educationAndExperience}. Ambitioner: ${mentee.ambitionsAndCareer}. Intressen: ${mentee.interests.join(", ")}. Utvecklingsområden: ${mentee.developmentAreas}. Behöver betalt jobb/praktik: ${mentee.needsPaidWorkNow ? "Ja" : "Nej"}.
${feedbackNote ? `Senaste feedback att anpassa efter: ${feedbackNote}` : ""}

Svara ENDAST med en giltig JSON-array med 3 objekt (Möte 1, 2, 3), där varje objekt har exakt fälten:
meetingNumber (1|2|3), title (string), goal (string), timeBreakdown (string), agenda (string[]), personalTopics (string[]), discussionQuestions (string[]), alternativeTopics (string[]), tasksForNextMeeting (string[]).`;

    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      input: [{ role: "user", content: prompt }],
    });

    const text = extractOutputText(res);
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("Kunde inte tolka AI-svaret för programmet.");
    }
    return JSON.parse(jsonMatch[0]) as MeetingPlan[];
  });

export const generateConversationPromptsFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { mentor: MentorProfile; mentee: MenteeProfile; situation: string }) => data,
  )
  .handler(async ({ data }) => {
    const { mentor, mentee, situation } = data;
    const prompt = `Du är en diskret samtalsassistent under ett mentorskapsmöte hos F1RST.
Mentor: ${mentor.interests.join(", ")}, ${mentor.educationAndExperience}.
Adept: ${mentee.interests.join(", ")}, ${mentee.ambitionsAndCareer}.
Nuvarande läge i samtalet: ${situation}

Ge 4 naturliga, varma och konkreta samtalsförslag/frågor på svenska som gör samtalet levande utan att kännas stelt.
Svara ENDAST med en giltig JSON-array av 4 strängar.`;

    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      input: [{ role: "user", content: prompt }],
    });

    const text = extractOutputText(res);
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("Kunde inte tolka AI-svaret för samtalsförslagen.");
    }
    return JSON.parse(jsonMatch[0]) as string[];
  });