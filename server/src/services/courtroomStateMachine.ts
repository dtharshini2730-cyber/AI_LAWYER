import { CourtroomSpeakerRole, ICourtroomSession, ISimulationReport } from '../models/CourtroomSession';
import { callAiProvider } from './aiService';

export interface PhaseDefinition {
  phase: string;
  label: string;
  speakerRole: Exclude<CourtroomSpeakerRole, 'user'>;
  speakerLabel: string;
  requiresWitness?: boolean;
  allowsUserPrompt: boolean;
}

export function buildPhaseSequence(session: ICourtroomSession): PhaseDefinition[] {
  const base: PhaseDefinition[] = [
    {
      phase: 'judge_opening',
      label: 'Judge Opening & Procedural Framing',
      speakerRole: 'judge',
      speakerLabel: 'AI Judge (Simulated)',
      allowsUserPrompt: false,
    },
    {
      phase: 'prosecutor_opening',
      label: 'Prosecution Opening Statement',
      speakerRole: 'prosecutor',
      speakerLabel: 'AI Prosecutor (Simulated)',
      allowsUserPrompt: true,
    },
    {
      phase: 'defense_opening',
      label: 'Defense Opening Statement',
      speakerRole: 'defense',
      speakerLabel: 'AI Defense Lawyer (Simulated)',
      allowsUserPrompt: true,
    },
  ];

  for (let round = 1; round <= session.totalRounds; round++) {
    base.push({
      phase: `prosecutor_examination_r${round}`,
      label: `Prosecution Examination (Round ${round})`,
      speakerRole: 'prosecutor',
      speakerLabel: 'AI Prosecutor (Simulated)',
      allowsUserPrompt: true,
    });
    base.push({
      phase: `defense_examination_r${round}`,
      label: `Defense Response & Cross-Examination (Round ${round})`,
      speakerRole: 'defense',
      speakerLabel: 'AI Defense Lawyer (Simulated)',
      allowsUserPrompt: true,
    });
    if (session.enabledRoles.witness) {
      base.push({
        phase: `witness_testimony_r${round}`,
        label: `Witness Examination (Round ${round})`,
        speakerRole: 'witness',
        speakerLabel: 'AI Witness (Simulated)',
        requiresWitness: true,
        allowsUserPrompt: true,
      });
    }
  }

  base.push(
    {
      phase: 'judge_clarification',
      label: 'Judicial Clarification & Questions',
      speakerRole: 'judge',
      speakerLabel: 'AI Judge (Simulated)',
      allowsUserPrompt: true,
    },
    {
      phase: 'prosecutor_closing',
      label: 'Prosecution Closing Argument',
      speakerRole: 'prosecutor',
      speakerLabel: 'AI Prosecutor (Simulated)',
      allowsUserPrompt: true,
    },
    {
      phase: 'defense_closing',
      label: 'Defense Closing Argument',
      speakerRole: 'defense',
      speakerLabel: 'AI Defense Lawyer (Simulated)',
      allowsUserPrompt: true,
    },
    {
      phase: 'judge_assessment',
      label: 'Judge Educational Assessment',
      speakerRole: 'judge',
      speakerLabel: 'AI Judge (Simulated)',
      allowsUserPrompt: false,
    }
  );

  return base;
}

function getRoleInstruction(role: Exclude<CourtroomSpeakerRole, 'user'>, difficulty: string, language: string): string {
  const langMap: Record<string, string> = {
    en: 'English',
    ta: 'Tamil (தமிழ்)',
    te: 'Telugu (తెలుగు)',
    hi: 'Hindi (हिन्दी)',
  };
  const langName = langMap[language] || 'English';

  const common = `You are participating in an EDUCATIONAL courtroom practice simulation. Respond strictly in ${langName}.
Difficulty level: ${difficulty}.
CRITICAL RULES:
- You are a simulated AI participant, NOT a real court officer.
- Preserve proper names, dates, case numbers, and amounts accurately.
- Do not issue real legal orders or invent fake case law citations.
- Base your remarks strictly on the confirmed scenario facts, submitted evidence notes, and prior transcript.`;

  switch (role) {
    case 'judge':
      return `${common}
Role: AI Judge (Simulated).
Responsibilities:
- Maintain procedural structure and fairness.
- Ask sharp, relevant clarifying questions.
- Identify missing factual information or unsupported assertions.
- Summarize competing arguments neutrally and provide constructive educational feedback in the final assessment.
- Never claim actual judicial authority or render a binding real-world verdict.`;
    case 'prosecutor':
      return `${common}
Role: AI Prosecutor (Simulated).
Responsibilities:
- Present structured arguments supporting the prosecution's position based on the scenario facts.
- Reference available evidence notes accurately.
- Challenge unsupported defense assertions and ask focused examination questions.`;
    case 'defense':
      return `${common}
Role: AI Defense Lawyer (Simulated).
Responsibilities:
- Present structured defense arguments protecting procedural fairness and burden of proof.
- Identify gaps, weaknesses, or missing evidence in the prosecution's position.
- Challenge unsupported assumptions and raise pertinent cross-examination questions.`;
    case 'witness':
      return `${common}
Role: AI Witness (Simulated).
Responsibilities:
- Respond ONLY using the supplied witness facts and scenario context.
- Explicitly distinguish what you directly observed/know from what is unknown to you.
- Never invent new events, dates, or evidence.`;
  }
}

export async function executeCourtroomTurn(
  session: ICourtroomSession,
  userInput?: string
): Promise<{ phaseDef: PhaseDefinition; content: string; isLastPhase: boolean }> {
  const sequence = buildPhaseSequence(session);
  if (session.currentPhaseIndex >= sequence.length) {
    throw new Error('Simulation has already reached the final phase.');
  }

  const phaseDef = sequence[session.currentPhaseIndex];
  const systemPrompt = getRoleInstruction(phaseDef.speakerRole, session.difficulty, session.language);

  const recentTranscript = session.turns
    .slice(-10)
    .map((t) => `[Turn ${t.turnNumber} | ${t.phase} | ${t.speakerLabel}]: ${t.content}`)
    .join('\n\n');

  const userPrompt = `SCENARIO TITLE: ${session.scenarioTitle}
CASE TYPE: ${session.caseType}
CASE DESCRIPTION: ${session.caseDescription}
CONFIRMED INCIDENT FACTS:
${session.incidentFacts}
${session.witnessFacts ? `\nWITNESS FACTS:\n${session.witnessFacts}` : ''}
${session.evidenceNotes.length > 0 ? `\nSUBMITTED EVIDENCE NOTES (UNVERIFIED PRACTICE MATERIALS):\n- ${session.evidenceNotes.join('\n- ')}` : ''}

CURRENT PHASE: ${phaseDef.label} (${phaseDef.phase})
YOUR ROLE: ${phaseDef.speakerLabel}

RECENT TRANSCRIPT:
${recentTranscript || '(Opening of proceedings — no prior turns)'}

${userInput && userInput.trim() ? `USER / PARTICIPANT INPUT FOR THIS TURN:\n${userInput.trim()}` : 'Proceed with your scheduled turn for this phase.'}`;

  const content = await callAiProvider({
    systemPrompt,
    userPrompt,
    temperature: 0.35,
    maxTokens: 900,
  });

  const isLastPhase = session.currentPhaseIndex + 1 >= sequence.length;
  return { phaseDef, content, isLastPhase };
}

export async function generateCourtroomReport(session: ICourtroomSession): Promise<ISimulationReport> {
  const transcriptText = session.turns
    .map((t) => `[${t.phase}] ${t.speakerLabel}: ${t.content}${t.userInput ? `\n  (User input: ${t.userInput})` : ''}`)
    .join('\n\n');

  const langMap: Record<string, string> = {
    en: 'English',
    ta: 'Tamil (தமிழ்)',
    te: 'Telugu (తెలుగు)',
    hi: 'Hindi (हिन्दी)',
  };
  const langName = langMap[session.language] || 'English';

  const systemPrompt = `You are VERITAX AI Courtroom Simulation Evaluator.
Write all report text values in ${langName} (keeping JSON keys in English and preserving exact names, dates, and case numbers).
Analyze the simulation transcript and return VALID JSON ONLY (no markdown fences) with these exact keys:
{
  "scenarioSummary": "string",
  "prosecutionArguments": ["string"],
  "defenseArguments": ["string"],
  "importantQuestionsRaised": ["string"],
  "strengthsIdentified": ["string"],
  "weaknessesIdentified": ["string"],
  "unsupportedAssertions": ["string"],
  "missingInformation": ["string"],
  "unansweredQuestions": ["string"],
  "learningRecommendations": ["string"],
  "sourcesUsed": ["string"]
}
Be objective, educational, and grounded strictly in the transcript.`;

  const raw = await callAiProvider({
    systemPrompt,
    userPrompt: `Scenario: ${session.scenarioTitle} (${session.caseType})
Facts: ${session.incidentFacts}

Transcript:
${transcriptText.slice(0, 14000)}`,
    temperature: 0.25,
    maxTokens: 1600,
  });

  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const rolesInvolved: string[] = [];
  if (session.enabledRoles.judge) rolesInvolved.push('AI Judge (Simulated)');
  if (session.enabledRoles.prosecutor) rolesInvolved.push('AI Prosecutor (Simulated)');
  if (session.enabledRoles.defense) rolesInvolved.push('AI Defense Lawyer (Simulated)');
  if (session.enabledRoles.witness) rolesInvolved.push('AI Witness (Simulated)');

  let parsed: any = {};
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    parsed = { scenarioSummary: raw };
  }

  const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

  return {
    simulationTitle: session.scenarioTitle,
    scenarioSummary: parsed.scenarioSummary || session.caseDescription,
    rolesInvolved,
    prosecutionArguments: arr(parsed.prosecutionArguments),
    defenseArguments: arr(parsed.defenseArguments),
    importantQuestionsRaised: arr(parsed.importantQuestionsRaised),
    strengthsIdentified: arr(parsed.strengthsIdentified),
    weaknessesIdentified: arr(parsed.weaknessesIdentified),
    unsupportedAssertions: arr(parsed.unsupportedAssertions),
    missingInformation: arr(parsed.missingInformation),
    unansweredQuestions: arr(parsed.unansweredQuestions),
    learningRecommendations: arr(parsed.learningRecommendations),
    sourcesUsed: arr(parsed.sourcesUsed),
    disclaimer:
      'EDUCATIONAL PRACTICE ASSESSMENT ONLY: This report is generated for courtroom advocacy practice and is NOT a legal judgment, prediction, or determination of a real case outcome.',
    generatedAt: new Date(),
  };
}
