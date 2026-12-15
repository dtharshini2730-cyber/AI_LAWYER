import { env } from '../config/env';

export class AiServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 503, code = 'AI_SERVICE_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface AiCompletionParams {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}

export function getAiConfigStatus() {
  return {
    configured: Boolean(env.aiApiKey && env.aiApiKey.trim().length > 0),
    provider: env.aiProvider,
    model: env.aiModel,
  };
}

export async function callAiProvider(params: AiCompletionParams): Promise<string> {
  if (!env.aiApiKey || env.aiApiKey.trim().length === 0) {
    throw new AiServiceError(
      'AI provider API key is not configured on the backend. Set AI_PROVIDER, AI_API_KEY, and AI_MODEL in server/.env to enable live AI responses.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  const provider = env.aiProvider;
  const temperature = params.temperature ?? 0.4;
  const maxTokens = params.maxTokens ?? 1400;

  try {
    if (provider === 'gemini') {
      const model = env.aiModel || 'gemini-3.1-flash-lite';
      const baseUrl = env.aiBaseUrl || 'https://generativelanguage.googleapis.com/v1beta';
      const url = `${baseUrl}/models/${model}:generateContent?key=${encodeURIComponent(env.aiApiKey)}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: params.systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: params.userPrompt }] }],
          generationConfig: { temperature, maxOutputTokens: maxTokens },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new AiServiceError(`Gemini API error (${response.status}): ${errText}`, 502, 'AI_PROVIDER_ERROR');
      }

      const data: any = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new AiServiceError('AI provider returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
      }
      return text.trim();
    }

    if (provider === 'anthropic') {
      const baseUrl = env.aiBaseUrl || 'https://api.anthropic.com/v1';
      const response = await fetch(`${baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.aiApiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: env.aiModel || 'claude-3-5-sonnet-latest',
          max_tokens: maxTokens,
          temperature,
          system: params.systemPrompt,
          messages: [{ role: 'user', content: params.userPrompt }],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new AiServiceError(`Anthropic API error (${response.status}): ${errText}`, 502, 'AI_PROVIDER_ERROR');
      }

      const data: any = await response.json();
      const text = data?.content?.[0]?.text;
      if (!text) {
        throw new AiServiceError('AI provider returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
      }
      return text.trim();
    }

    // Default: openai or openai-compatible
    const baseUrl = env.aiBaseUrl || 'https://api.openai.com/v1';
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.aiApiKey}`,
      },
      body: JSON.stringify({
        model: env.aiModel || 'gpt-4o-mini',
        temperature,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: params.systemPrompt },
          { role: 'user', content: params.userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new AiServiceError(`OpenAI-compatible API error (${response.status}): ${errText}`, 502, 'AI_PROVIDER_ERROR');
    }

    const data: any = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) {
      throw new AiServiceError('AI provider returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
    }
    return text.trim();
  } catch (err) {
    if (err instanceof AiServiceError) throw err;
    throw new AiServiceError(
      `Failed to connect to AI provider (${provider}): ${(err as Error).message}`,
      502,
      'AI_CONNECTION_ERROR'
    );
  }
}

export type SupportedLanguage = 'en' | 'ta' | 'te' | 'hi';

const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  ta: 'Tamil (தமிழ்)',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
};

export async function generateLegalAssistantReply(params: {
  question: string;
  language: SupportedLanguage;
  history: { role: string; content: string }[];
}): Promise<{ answer: string; sources: string[] }> {
  const targetLang = LANGUAGE_NAMES[params.language] || 'English';
  const systemPrompt = `You are VERITAX AI Legal Information Assistant.
Respond strictly in ${targetLang}.
Rules:
1. Explain legal concepts in clear, simple language for citizens.
2. Preserve proper names, dates, case numbers, monetary amounts, and official statutory terms accurately.
3. NEVER invent case citations, judgment numbers, or statutory sections if you are not certain.
4. If reliable legal information is unavailable or jurisdiction-specific details are missing, state the limitation clearly in ${targetLang}.
5. Always include a brief note in ${targetLang} that this is general legal information and does not replace advice from a qualified lawyer.`;

  const historyContext = params.history
    .slice(-6)
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join('\n');

  const userPrompt = `${historyContext ? `Previous conversation:\n${historyContext}\n\n` : ''}User question: ${params.question}`;
  const answer = await callAiProvider({ systemPrompt, userPrompt, temperature: 0.3 });
  return { answer, sources: [] };
}

export async function generateComplaintDraft(params: {
  complainantName: string;
  contactDetails: string;
  incidentLocation: string;
  incidentDate: string;
  incidentCategory: string;
  incidentDescription: string;
  supportingInfo?: string;
  language?: SupportedLanguage;
}): Promise<string> {
  const targetLang = LANGUAGE_NAMES[params.language || 'en'] || 'English';
  const systemPrompt = `You are VERITAX AI Complaint Drafting Assistant.
Respond strictly in ${targetLang}.
Generate a structured, formal police complaint draft based ONLY on the facts provided by the user.
Rules:
1. Preserve all names, contact details, dates, locations, case numbers, and amounts accurately.
2. Do not invent facts, witnesses, or statutory sections not supported by the input.
3. Clearly mark missing details as [TO BE VERIFIED / ADDED BY COMPLAINANT].
4. Include a prominent header stating: "DRAFT COMPLAINT FOR REVIEW — NOT AN OFFICIALLY REGISTERED FIR".`;

  const userPrompt = `Complainant Name: ${params.complainantName}
Contact Details: ${params.contactDetails}
Incident Location: ${params.incidentLocation}
Incident Date: ${params.incidentDate}
Category: ${params.incidentCategory}
Description: ${params.incidentDescription}
Supporting Info: ${params.supportingInfo || 'None provided'}`;

  return callAiProvider({ systemPrompt, userPrompt, temperature: 0.25 });
}

export async function analyzeLegalDocument(params: {
  documentName: string;
  documentText: string;
  language?: SupportedLanguage;
}): Promise<{
  summary: string;
  importantDates: string[];
  partiesInvolved: string[];
  importantClauses: string[];
  keyPoints: string[];
  potentialIssues: string[];
}> {
  const targetLang = LANGUAGE_NAMES[params.language || 'en'] || 'English';
  const systemPrompt = `You are VERITAX AI Legal Document Analyst.
Analyze the provided document text and respond in ${targetLang} (while keeping JSON keys in English and preserving exact names, dates, case numbers, and monetary amounts from the source document).
Return valid JSON ONLY (no markdown fences) with these exact keys:
{
  "summary": "string",
  "importantDates": ["string"],
  "partiesInvolved": ["string"],
  "importantClauses": ["string"],
  "keyPoints": ["string"],
  "potentialIssues": ["string"]
}
Strictly separate extracted facts from observations. Do not invent dates, parties, or clauses not present in the text.`;

  const raw = await callAiProvider({
    systemPrompt,
    userPrompt: `Document Name: ${params.documentName}\n\nDocument Content:\n${params.documentText.slice(0, 12000)}`,
    temperature: 0.2,
  });

  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    return {
      summary: parsed.summary || 'No summary generated.',
      importantDates: Array.isArray(parsed.importantDates) ? parsed.importantDates : [],
      partiesInvolved: Array.isArray(parsed.partiesInvolved) ? parsed.partiesInvolved : [],
      importantClauses: Array.isArray(parsed.importantClauses) ? parsed.importantClauses : [],
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
      potentialIssues: Array.isArray(parsed.potentialIssues) ? parsed.potentialIssues : [],
    };
  } catch {
    return {
      summary: raw,
      importantDates: [],
      partiesInvolved: [],
      importantClauses: [],
      keyPoints: [],
      potentialIssues: ['Structured JSON parsing was incomplete; review summary above.'],
    };
  }
}

export async function explainDocumentForCitizen(params: {
  documentName: string;
  documentText: string;
  language: SupportedLanguage;
}): Promise<string> {
  const targetLang = LANGUAGE_NAMES[params.language] || 'English';
  const systemPrompt = `You are VERITAX AI Citizen Document Explainer.
Regardless of whether the uploaded document is written in English, Tamil, Telugu, Hindi, or another language, write your explanation strictly in ${targetLang} so a non-lawyer can understand it clearly.
Include:
1. What this document is about.
2. Key obligations, dates, amounts, or rights mentioned.
3. Parts that may need attention from a qualified lawyer.
Rules:
- Preserve proper names, dates, case numbers, monetary amounts, and key legal terms accurately.
- Do not modify or alter the original document facts, and do not invent content not in the document.
- Add a clear disclaimer in ${targetLang} that this is an educational explanation, not legal advice.`;

  return callAiProvider({
    systemPrompt,
    userPrompt: `Document: ${params.documentName}\n\nContent:\n${params.documentText.slice(0, 12000)}`,
    temperature: 0.3,
  });
}

export async function generateLegalDocumentDraft(params: {
  templateType: string;
  title: string;
  parties: string;
  factsAndInstructions: string;
  language?: SupportedLanguage;
}): Promise<string> {
  const targetLang = LANGUAGE_NAMES[params.language || 'en'] || 'English';
  const systemPrompt = `You are VERITAX AI Legal Drafting Assistant for advocates.
Write the draft in ${targetLang} while preserving exact legal names, dates, case numbers, and amounts.
Generate a structured ${params.templateType} draft based strictly on the provided details.
Include a top banner: "AI-GENERATED DRAFT — REQUIRES PROFESSIONAL ADVOCATE REVIEW BEFORE USE".
Mark any missing factual particulars as [INSERT DETAIL]. Do not fabricate case law citations.`;

  const userPrompt = `Template: ${params.templateType}
Title: ${params.title}
Parties: ${params.parties}
Facts & Instructions: ${params.factsAndInstructions}`;

  return callAiProvider({ systemPrompt, userPrompt, temperature: 0.25, maxTokens: 1800 });
}

export async function generateBailAssistance(params: {
  caseTitle: string;
  offenseCategory: string;
  custodyStatus: string;
  keyFacts: string;
  supportingGrounds: string;
  language?: SupportedLanguage;
}): Promise<string> {
  const targetLang = LANGUAGE_NAMES[params.language || 'en'] || 'English';
  const systemPrompt = `You are VERITAX AI Bail Research & Drafting Assistant for advocates.
Respond strictly in ${targetLang} while preserving exact names, dates, case numbers, and statutory references.
Provide preliminary bail preparation notes, a supporting document checklist, and an initial draft outline.
Rules:
1. Clearly state in ${targetLang} that AI output does not guarantee bail or constitute a judicial decision.
2. Do not fabricate case citations or statutory amendments.`;

  const userPrompt = `Case Title: ${params.caseTitle}
Offense Category: ${params.offenseCategory}
Custody Status: ${params.custodyStatus}
Key Facts: ${params.keyFacts}
Supporting Grounds: ${params.supportingGrounds}`;

  return callAiProvider({ systemPrompt, userPrompt, temperature: 0.25, maxTokens: 1600 });
}
