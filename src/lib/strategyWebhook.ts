import type {
  StrategyAnalysisResponse,
  StrategyAnalysisResult,
  StrategyFormContext,
  StrategyRecommendation,
} from '@/src/types/strategyAnalysis';

const RECOMMENDATIONS: readonly StrategyRecommendation[] = ['ACT', 'THINK', 'WATCH'];

/** Thrown when the wire shape is wrong or `result` cannot be unwrapped. */
const STRATEGY_MISSING_RESULT_ERROR =
  'Invalid response from analysis engine: missing or empty "result". Check the n8n "Respond to Webhook" body includes { "result": { ... } }.';

const WRAPPER_KEYS = ['data', 'body', 'output', 'response', 'payload'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function shouldLogStrategyResponse(): boolean {
  return import.meta.env.DEV || import.meta.env.VITE_DEBUG_STRATEGY_WEBHOOK === 'true';
}

function logStrategyResponse(stage: string, payload: unknown): void {
  if (!shouldLogStrategyResponse()) return;
  try {
    console.info(`[Mapegy strategy] ${stage}:`, payload);
  } catch {
    console.info(`[Mapegy strategy] ${stage}:`, String(payload));
  }
}

function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, '');
}

function normalizeRecommendation(value: unknown): StrategyRecommendation {
  const raw = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (RECOMMENDATIONS.includes(raw as StrategyRecommendation)) {
    return raw as StrategyRecommendation;
  }
  throw new Error(
    `Invalid recommendation: expected one of ${RECOMMENDATIONS.join(', ')}`
  );
}

/**
 * Coerces n8n / LLM output to trimmed text (strings, numbers, booleans).
 * Empty after coercion → undefined.
 */
function pickText(obj: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const k of keys) {
    if (!(k in obj)) continue;
    const v = obj[k];
    if (v == null) continue;
    if (typeof v === 'string') {
      const t = v.trim();
      if (t) return t;
      continue;
    }
    if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    if (typeof v === 'boolean') return v ? 'true' : 'false';
  }
  return undefined;
}

/** Parse JSON string or pass through object; drill into single-element arrays. */
function unwrapToObject(value: unknown, depth = 0): Record<string, unknown> | null {
  if (depth > 24) return null;
  if (value == null) return null;

  if (typeof value === 'string') {
    const t = value.trim();
    if (!t.startsWith('{') && !t.startsWith('[')) return null;
    try {
      const parsed: unknown = JSON.parse(t);
      return unwrapToObject(parsed, depth + 1);
    } catch {
      return null;
    }
  }

  if (isRecord(value)) return value;

  if (Array.isArray(value) && value.length > 0) {
    return unwrapToObject(value[0], depth + 1);
  }

  return null;
}

/** If n8n stored a stringified JSON object in `json` / similar, unwrap it (one object level). */
function maybeRecord(value: unknown): Record<string, unknown> | null {
  return unwrapToObject(value, 0);
}

/** n8n rows: `{ json: { ... } }`; otherwise return the row as-is. */
function unwrapJsonProperty(first: Record<string, unknown>): Record<string, unknown> {
  const rec = maybeRecord(first.json);
  if (rec) return rec;
  return first;
}

/**
 * Resolves to the JSON object that should carry `result` (webhook body or first execution item).
 */
function getEnvelopeRecord(json: unknown): Record<string, unknown> | null {
  if (json == null) return null;

  if (Array.isArray(json)) {
    if (json.length === 0) return null;
    const first = json[0];
    return isRecord(first) ? unwrapJsonProperty(first) : null;
  }

  if (!isRecord(json)) return null;

  const items = json.items;
  if (Array.isArray(items) && items.length > 0) {
    const firstItem = items[0];
    if (isRecord(firstItem)) return unwrapJsonProperty(firstItem);
  }

  return json;
}

/** Some proxies / nodes wrap the real body one level under `data` | `body` | etc. */
function liftCommonWrappers(envelope: Record<string, unknown>): Record<string, unknown> {
  let current: Record<string, unknown> = envelope;
  for (let i = 0; i < 8; i++) {
    if (hasNonEmptyResultKey(current)) return current;
    let next: Record<string, unknown> | null = null;
    for (const key of WRAPPER_KEYS) {
      if (!(key in current)) continue;
      const child = maybeRecord(current[key]);
      if (child) {
        next = child;
        break;
      }
    }
    if (!next) return current;
    current = next;
  }
  return current;
}

function hasNonEmptyResultKey(envelope: Record<string, unknown>): boolean {
  for (const key of ['result', 'Result'] as const) {
    if (!Object.prototype.hasOwnProperty.call(envelope, key)) continue;
    const v = envelope[key];
    if (v == null) continue;
    if (typeof v === 'string' && !v.trim()) continue;
    return true;
  }
  return false;
}

function getResultRaw(envelope: Record<string, unknown>): unknown {
  if ('result' in envelope) return envelope.result;
  if ('Result' in envelope) return envelope['Result'];
  return undefined;
}

/**
 * Normalizes the object inside `response.result` (snake_case or common camelCase aliases).
 */
function buildFromFlexibleRecord(r: Record<string, unknown>): StrategyAnalysisResult {
  const summary = pickText(r, 'summary', 'Summary');
  const relevance = pickText(r, 'relevance', 'Relevance');
  const strategic_fit = pickText(
    r,
    'strategic_fit',
    'strategicFit',
    'Strategic_fit',
    'strategic fit'
  );
  const readiness_fit = pickText(
    r,
    'readiness_fit',
    'readinessFit',
    'Readiness_fit',
    'readiness_risk_fit',
    'readiness_and_risk_fit',
    'readiness & risk fit'
  );
  const recommendation = r.recommendation ?? r.Recommendation;

  if (!summary) throw new Error('missing summary');
  if (!relevance) throw new Error('missing relevance');
  if (!strategic_fit) throw new Error('missing strategic_fit');
  if (!readiness_fit) throw new Error('missing readiness_fit');

  return {
    summary,
    relevance,
    strategic_fit,
    readiness_fit,
    recommendation: normalizeRecommendation(recommendation),
  };
}

/**
 * Expects n8n to send `{ "result": { summary, relevance, … } }`, optionally wrapped
 * (array row, `items[0].json`, `body`/`data`, stringified JSON, etc.).
 */
export function parseStrategyWebhookResponse(json: unknown): StrategyAnalysisResponse {
  if (json == null) {
    throw new Error(STRATEGY_MISSING_RESULT_ERROR);
  }

  const envelope = getEnvelopeRecord(json);
  if (!envelope) {
    throw new Error(STRATEGY_MISSING_RESULT_ERROR);
  }

  const lifted = liftCommonWrappers(envelope);

  if (!hasNonEmptyResultKey(lifted)) {
    throw new Error(STRATEGY_MISSING_RESULT_ERROR);
  }

  const rawResult = getResultRaw(lifted);
  const inner = unwrapToObject(rawResult, 0);
  if (!inner) {
    throw new Error(STRATEGY_MISSING_RESULT_ERROR);
  }

  try {
    const result = buildFromFlexibleRecord(inner);
    return { result };
  } catch (e) {
    const hint =
      e instanceof Error && e.message
        ? ` Invalid fields in "result": ${e.message}`
        : '';
    throw new Error(
      `Invalid response from analysis engine: could not read required fields inside "result".${hint}`
    );
  }
}

export interface PostStrategyAnalysisOptions {
  signal?: AbortSignal;
}

const DEV_PROXY_PATH = '/n8n-strategy-webhook';

function resolveFetchUrl(configuredWebhookUrl: string): string {
  const u = configuredWebhookUrl.trim();
  if (!u) return u;
  if (!import.meta.env.DEV) return u;
  try {
    const parsed = new URL(u);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return DEV_PROXY_PATH;
    }
  } catch {
    /* relative URL — use as-is */
  }
  return u;
}

function parseJsonSafe(rawText: string): unknown {
  const text = stripBom(rawText).trim();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    throw new Error('Invalid response: body is not valid JSON');
  }
}

/**
 * POST `{ context, technology }` to the n8n webhook and return the validated `{ result }` payload.
 */
export async function postStrategyAnalysis(
  webhookUrl: string,
  context: StrategyFormContext,
  technology: string,
  options: PostStrategyAnalysisOptions = {}
): Promise<StrategyAnalysisResponse> {
  const trimmedUrl = webhookUrl.trim();
  if (!trimmedUrl) {
    throw new Error('Webhook URL is not configured (set VITE_N8N_WEBHOOK_URL).');
  }

  const fetchUrl = resolveFetchUrl(trimmedUrl);

  const res = await fetch(fetchUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ context, technology }),
    signal: options.signal,
  });

  const rawText = await res.text();

  if (!res.ok) {
    const snippet = rawText.replace(/\s+/g, ' ').slice(0, 240);
    throw new Error(
      snippet
        ? `Analysis request failed (${res.status}): ${snippet}`
        : `Analysis request failed (${res.status})`
    );
  }

  const json = parseJsonSafe(rawText);
  logStrategyResponse('full JSON response (before validation)', json);

  return parseStrategyWebhookResponse(json);
}
