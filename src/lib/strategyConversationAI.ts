import type { FieldKey } from '@/src/lib/strategyInterviewer';
import type { StrategyFormContext } from '@/src/types/strategyAnalysis';

export type ConversationIntent = 'answer' | 'clarify' | 'small_talk' | 'edit' | 'off_topic';
export type ConversationTone = 'direct' | 'supportive' | 'friendly';

export interface ConversationTurnAIResult {
  intent: ConversationIntent;
  tone: ConversationTone;
  reply: string;
  extracted: Partial<Record<FieldKey, string | number | boolean>>;
  confidence: Partial<Record<FieldKey, number>>;
}

interface AnalyzeTurnInput {
  userText: string;
  expectedField: FieldKey | null;
  context: StrategyFormContext;
  resolved: Record<FieldKey, boolean>;
  recentMessages: Array<{ role: 'assistant' | 'user'; text: string }>;
}

function readOpenAiApiKey(): string {
  try {
    const key = (process as { env?: { OPENAI_API_KEY?: string } })?.env?.OPENAI_API_KEY;
    return typeof key === 'string' ? key.trim() : '';
  } catch {
    return '';
  }
}

function stripCodeFence(raw: string): string {
  const t = raw.trim();
  const fenced = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : t;
}

function toRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function parseJsonSafe(text: string): Record<string, unknown> | null {
  const cleaned = stripCodeFence(text);
  try {
    const parsed: unknown = JSON.parse(cleaned);
    return toRecord(parsed);
  } catch {
    return null;
  }
}

function isIntent(v: unknown): v is ConversationIntent {
  return v === 'answer' || v === 'clarify' || v === 'small_talk' || v === 'edit' || v === 'off_topic';
}

function isTone(v: unknown): v is ConversationTone {
  return v === 'direct' || v === 'supportive' || v === 'friendly';
}

export async function analyzeConversationTurn(input: AnalyzeTurnInput): Promise<ConversationTurnAIResult | null> {
  const apiKey = readOpenAiApiKey();
  if (!apiKey) return null;

  const prompt = [
    'Task: classify this user turn and extract structured strategy fields.',
    'Output must be STRICT JSON only.',
    '',
    'Intents: answer | clarify | small_talk | edit | off_topic',
    'Tone: direct | supportive | friendly',
    '',
    'Hard rules:',
    '- If user input is low-information (examples: "x", "ok", "...", "test"), DO NOT extract values.',
    '- If expected field is unresolved and user asks "why" or asks for explanation, use intent "clarify".',
    '- If the user message is only a clarification or confusion cue (examples: "what?", "like what", "huh?", "what do you mean") with no real answer, use intent "clarify", leave extracted empty {}, leave confidence empty {}, and reply with a brief explanation plus the same question again.',
    '- For small talk ("hi", "thanks", "how are you"), use "small_talk".',
    '- If user says they are unsure where to start (examples: "where do i begin", "i do not know what to write"), reply with guided onboarding: briefly explain what information you need, offer 2-3 concrete example answers, then ask the next questionnaire question.',
    '- For corrections ("change", "edit", "no, update"), use "edit".',
    '- Keep reply natural and human, 1-2 short sentences.',
    '- Confidence per extracted field must be between 0 and 1.',
    '- Only use allowed field keys.',
    '- Offer field: if the user only names the type (product / service / platform), including phrases like "i said i offer product", extract only the canonical label: Product, Service, or Platform — never store the whole sentence.',
    '- Industry: never extract from meta requests such as "give me examples", "show me examples", or short confused questions.',
    '- Target customer: never extract navigation phrases ("ok next", "let\'s go", "move on") as a customer segment.',
    '- If the user asks what a label means (examples: "what\'s esg", "what is oem", "what does high mean") use intent "clarify", empty extracted {}, and do not record strategic_priority just because the message contains "esg" or risk just because it contains "high".',
    '',
    'Allowed field keys:',
    'role, industry, time_horizon, strategic_priority, risk_appetite, offer, target_customer, customer_problem_solved, usp, internal_capabilities_score, dedicated_team_exists, budget_available',
    '',
    `Expected field: ${input.expectedField ?? 'none'}`,
    `Resolved fields: ${JSON.stringify(input.resolved)}`,
    `Context: ${JSON.stringify(input.context)}`,
    `Recent messages: ${JSON.stringify(input.recentMessages.slice(-6))}`,
    `User message: ${JSON.stringify(input.userText)}`,
    '',
    'Return exactly:',
    '{',
    '  "intent": "answer|clarify|small_talk|edit|off_topic",',
    '  "tone": "direct|supportive|friendly",',
    '  "reply": "string",',
    '  "extracted": { "field_key": "value" },',
    '  "confidence": { "field_key": 0.0 }',
    '}',
  ].join('\n');

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a strict JSON conversation router for a strategy interview assistant. Never output markdown. Never invent values when uncertain.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok) return null;
  const raw: unknown = await res.json();
  const record = toRecord(raw);
  const choices = Array.isArray(record?.choices) ? record.choices : [];
  const first = toRecord(choices[0]);
  const message = toRecord(first?.message);
  const text = typeof message?.content === 'string' ? message.content : '';
  if (!text) return null;

  const parsed = parseJsonSafe(text);
  if (!parsed) return null;

  const intent = isIntent(parsed.intent) ? parsed.intent : 'answer';
  const tone = isTone(parsed.tone) ? parsed.tone : 'supportive';
  const reply = typeof parsed.reply === 'string' && parsed.reply.trim() ? parsed.reply.trim() : '';

  const extractedRaw = toRecord(parsed.extracted) ?? {};
  const confidenceRaw = toRecord(parsed.confidence) ?? {};
  const extracted: Partial<Record<FieldKey, string | number | boolean>> = {};
  const confidence: Partial<Record<FieldKey, number>> = {};

  const validKeys: FieldKey[] = [
    'role',
    'industry',
    'time_horizon',
    'strategic_priority',
    'risk_appetite',
    'offer',
    'target_customer',
    'customer_problem_solved',
    'usp',
    'internal_capabilities_score',
    'dedicated_team_exists',
    'budget_available',
  ];

  for (const key of validKeys) {
    const val = extractedRaw[key];
    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      extracted[key] = val;
    }
    const conf = confidenceRaw[key];
    if (typeof conf === 'number' && Number.isFinite(conf)) {
      confidence[key] = Math.max(0, Math.min(1, conf));
    }
  }

  return { intent, tone, reply, extracted, confidence };
}

