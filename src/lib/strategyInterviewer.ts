import type { StrategyFormContext } from '@/src/types/strategyAnalysis';

export type SectionKey = 'customer_context' | 'value_proposition' | 'adoption_readiness_arl';
export type FieldKey =
  | 'role'
  | 'industry'
  | 'time_horizon'
  | 'strategic_priority'
  | 'risk_appetite'
  | 'offer'
  | 'target_customer'
  | 'customer_problem_solved'
  | 'usp'
  | 'internal_capabilities_score'
  | 'dedicated_team_exists'
  | 'budget_available';

export interface FieldDefinition {
  key: FieldKey;
  section: SectionKey;
  label: string;
  prompt: string;
  options?: string[];
  type: 'text' | 'category' | 'number' | 'boolean';
}

export const FIELD_DEFINITIONS: FieldDefinition[] = [
  {
    key: 'role',
    section: 'customer_context',
    label: 'Role',
    prompt: 'What role best describes you? I can map it to OEM, Supplier, Operator, Investor, or Other.',
    options: ['OEM', 'Supplier', 'Operator', 'Investor', 'Other'],
    type: 'category',
  },
  {
    key: 'industry',
    section: 'customer_context',
    label: 'Industry',
    prompt: 'Which industry are you operating in?',
    type: 'text',
  },
  {
    key: 'time_horizon',
    section: 'customer_context',
    label: 'Time Horizon',
    prompt: 'Which horizon should we optimize for: 2028, 2030, 2035, or 2040?',
    options: ['2028', '2030', '2035', '2040'],
    type: 'category',
  },
  {
    key: 'strategic_priority',
    section: 'customer_context',
    label: 'Strategic Priority',
    prompt: 'What is the main strategic priority: Revenue, Cost, ESG, Safety, or Productivity?',
    options: ['Revenue', 'Cost', 'ESG', 'Safety', 'Productivity'],
    type: 'category',
  },
  {
    key: 'risk_appetite',
    section: 'customer_context',
    label: 'Risk Appetite',
    prompt: 'How would you describe risk appetite: low, medium, or high?',
    options: ['low', 'medium', 'high'],
    type: 'category',
  },
  {
    key: 'offer',
    section: 'value_proposition',
    label: 'Offer',
    prompt: 'What do you offer today (product, service, or platform)?',
    type: 'text',
  },
  {
    key: 'target_customer',
    section: 'value_proposition',
    label: 'Target Customer',
    prompt: 'Who is the primary target customer?',
    type: 'text',
  },
  {
    key: 'customer_problem_solved',
    section: 'value_proposition',
    label: 'Problem Solved',
    prompt: 'What customer problem are you solving?',
    type: 'text',
  },
  {
    key: 'usp',
    section: 'value_proposition',
    label: 'USP',
    prompt: 'What is unique about your approach compared to alternatives?',
    type: 'text',
  },
  {
    key: 'internal_capabilities_score',
    section: 'adoption_readiness_arl',
    label: 'Internal Capabilities',
    prompt: 'What is your internal capabilities score? (1-5)',
    type: 'number',
  },
  {
    key: 'dedicated_team_exists',
    section: 'adoption_readiness_arl',
    label: 'Dedicated Team',
    prompt: 'Do you have a dedicated team for this initiative? (yes/no)',
    options: ['yes', 'no'],
    type: 'boolean',
  },
  {
    key: 'budget_available',
    section: 'adoption_readiness_arl',
    label: 'Budget Available',
    prompt: 'Do you already have budget allocated? (yes/no)',
    options: ['yes', 'no'],
    type: 'boolean',
  },
];

export const FIELD_BY_KEY = Object.fromEntries(FIELD_DEFINITIONS.map((d) => [d.key, d])) as Record<
  FieldKey,
  FieldDefinition
>;

export const FIELD_ORDER: FieldKey[] = FIELD_DEFINITIONS.map((f) => f.key);

export const INITIAL_CONTEXT: StrategyFormContext = {
  customer_context: {
    role: '',
    industry: '',
    time_horizon: '',
    strategic_priority: '',
    risk_appetite: '',
  },
  value_proposition: {
    offer: '',
    target_customer: '',
    customer_problem_solved: '',
    usp: '',
  },
  adoption_readiness_arl: {
    internal_capabilities_score: 0,
    dedicated_team_exists: false,
    budget_available: false,
  },
};

export const EMPTY_RESOLVED: Record<FieldKey, boolean> = FIELD_ORDER.reduce((acc, key) => {
  acc[key] = false;
  return acc;
}, {} as Record<FieldKey, boolean>);

function textNorm(input: string): string {
  return input.toLowerCase().trim();
}

/**
 * User is asking what a term means (e.g. "what's esg", "what is OEM") — not giving a field answer yet.
 * Must stay false for real answers like "what priority fits us best" or "what about revenue".
 */
export function isTermDefinitionQuestion(raw: string): boolean {
  const s = raw.trim();
  if (!s || s.length > 96) return false;
  const t = textNorm(s);

  if (/\b(priorities?|horizon|pick|choose|should\s+we|next\s+question|fits\s+us|for\s+us)\b/.test(t)) return false;
  if (/\b(we\s+|our\s+|my\s+company|i\s+think\s+we)\b/.test(t)) return false;

  if (/^what\s+does\s+[a-z0-9&][a-z0-9&/-]{0,20}\s+mean\??$/i.test(t)) return true;
  if (/^(define|explain|tell\s+me\s+what)\s+/i.test(t)) return true;
  if (/^what\s+is\s+[a-z0-9&].{0,40}\??$/i.test(t)) return true;

  if (/^(what's|whats)\s+/i.test(s)) {
    if (/\b(priority|revenue|cost|safety|productivity|oem|supplier)\b/.test(t) && t.length > 18) return false;
    if (/^(what's|whats)\s+[a-z0-9&][a-z0-9&/-]{0,24}\s*\??$/i.test(s)) return true;
  }

  return false;
}

export function parseRole(raw: string): string | null {
  if (isTermDefinitionQuestion(raw)) return null;
  const t = textNorm(raw);
  if (/\boem\b|original equipment|manufacturer|manufactur|we make\b/.test(t)) return 'OEM';
  if (/\bsupplier\b|vendor|tier\s?1|tier\s?2|saas|software (?:company|firm)|solution provider|we build|we develop|we sell software/.test(t))
    return 'Supplier';
  if (/\boperator\b|fleet|we run|we operate|operations?/.test(t)) return 'Operator';
  if (/\binvestor\b|vc\b|venture|private equity|capital\b|fund\b/.test(t)) return 'Investor';
  if (/\bother\b|not listed|something else/.test(t)) return 'Other';
  return null;
}

export function parseTimeHorizon(raw: string): string | null {
  if (isTermDefinitionQuestion(raw)) return null;
  const m = raw.match(/\b(2028|2030|2035|2040)\b/);
  return m ? m[1] : null;
}

export function parseStrategicPriority(raw: string): string | null {
  if (isTermDefinitionQuestion(raw)) return null;
  const t = textNorm(raw);
  if (/\brevenue\b|growth|sales|top-?line|market share/.test(t)) return 'Revenue';
  if (/\bcost\b|efficien|margin|opex|capex|savings/.test(t)) return 'Cost';
  if (/\besg\b|sustain|decarbon|emission|climate|carbon/.test(t)) return 'ESG';
  if (/\bsafety\b|incident|compliance|risk control|hse\b/.test(t)) return 'Safety';
  if (/\bproductivity\b|throughput|utilization|output|automation/.test(t)) return 'Productivity';
  return null;
}

export function parseRiskAppetite(raw: string): string | null {
  if (isTermDefinitionQuestion(raw)) return null;
  const t = textNorm(raw);
  if (/\blow\b|conservative|risk averse|cautious/.test(t)) return 'low';
  if (/\bmedium\b|balanced|moderate|middle/.test(t)) return 'medium';
  if (/\bhigh\b|aggressive|bold|comfortable with risk/.test(t)) return 'high';
  return null;
}

export function parseBoolean(raw: string): boolean | null {
  const t = textNorm(raw);
  if (/\b(yes|yep|yeah|true|available|have|exists|we do|we have)\b/.test(t)) return true;
  if (/\b(no|nope|false|not yet|none|without|don\'t have|do not have|not really)\b/.test(t)) return false;
  return null;
}

export function parseCapabilityScore(raw: string): number | null {
  const match = raw.match(/\b([1-5])(?:\s*\/\s*5)?\b/);
  if (!match) return null;
  return Number(match[1]);
}

const VAGUE_TEXT_PATTERNS = [
  /^n\/?a$/i,
  /^not sure$/i,
  /^unknown$/i,
  /^same$/i,
  /^none$/i,
  /^idk$/i,
  /^maybe$/i,
  /^perhaps$/i,
  /^i guess$/i,
  /^(tbd|tbc)$/i,
];

const LOW_INFORMATION_PATTERNS = [
  /^x+$/i,
  /^ok+$/i,
  /^test(?:ing)?$/i,
  /^random$/i,
  /^\.+$/,
  /^[-_]+$/,
  /^[a-z]$/i,
];

export function isVagueText(input: string): boolean {
  const t = input.trim();
  return VAGUE_TEXT_PATTERNS.some((p) => p.test(t)) || LOW_INFORMATION_PATTERNS.some((p) => p.test(t));
}

/** User is advancing the chat (“ok next”) rather than describing a customer segment. */
export function isConversationNavigatorText(raw: string): boolean {
  const t = textNorm(raw).replace(/[!?.]+$/g, '').trim();
  if (!t || t.length > 48) return false;
  if (/^(ok\s*|okay\s*)?\s*(next|got\s+it|cool)(\s+please)?$/i.test(t)) return true;
  if (/^(ok\s*,?\s*)?\s*(let'?s|lets)\s+go(\s+please)?$/i.test(t)) return true;
  if (/^(ok\s*,?\s*)?\s*(move\s+on|continue|skip|proceed)(\s+please)?$/i.test(t)) return true;
  if (/^(sounds?\s+good|fine| alright|all\s+good)$/i.test(t)) return true;
  if (/^thanks?\s*(you)?$/i.test(t)) return true;
  return false;
}

/** Phrases users say when asking for help — not an industry label. */
function isInvalidIndustryCandidate(raw: string): boolean {
  const t = textNorm(raw).replace(/[.,;:]+$/, '');
  if (!t) return true;
  if (/^(give|show|tell)\s+me\b/.test(t)) return true;
  if (/^(any|some)\s+examples?\b/.test(t)) return true;
  if (/^examples?\s*$/i.test(raw.trim())) return true;
  if (/\bexamples?\b/.test(t) && t.length < 48 && !/\b(industry|sector|like|such\s+as)\b/.test(t)) return true;
  if (/^what\b/.test(t) && t.length < 36) return true;
  if (/^how\b/.test(t) && t.length < 36) return true;
  if (/^i\s+(don'?t|do\s+not)\s+know\b/.test(t)) return true;
  return false;
}

const OFFER_TYPE_CANON: Record<string, string> = {
  product: 'Product',
  products: 'Product',
  service: 'Service',
  services: 'Service',
  platform: 'Platform',
  platforms: 'Platform',
};

function canonOfferKeyword(word: string): string | null {
  const w = textNorm(word).replace(/[.!?]+$/, '');
  return OFFER_TYPE_CANON[w] ?? null;
}

/** Strip conversational wrappers so “i said i offer product” → “product”. */
export function stripOfferConversationalWrappers(raw: string): string {
  let t = raw.trim().replace(/[.!?]+$/, '');
  for (let i = 0; i < 10; i++) {
    const prev = t;
    t = t
      .replace(/^(well\s*,?\s*|so\s*,?\s*|uh\s*,?\s*)+/i, '')
      .replace(/^(i|we)\s+said\s+/i, '')
      .replace(/^(i|we)\s+(offer|provide|sell)\s+/i, '')
      .replace(/^our\s+(?:product|service|platform|offering)\s+is\s+/i, '')
      .replace(/^(basically|actually|honestly|literally)\s+/i, '')
      .replace(/^something\s+like\s+/i, '')
      .replace(/^it'?s\s+(?:a\s+|an\s+)?/i, '')
      .replace(/^this\s+is\s+(?:a\s+|an\s+)?/i, '')
      .trim();
    if (t === prev) break;
  }
  return t.trim();
}

export function fieldConfidence(
  field: FieldKey,
  value: string | number | boolean,
  _ctx: StrategyFormContext
): number {
  if (typeof value === 'boolean') return 0.95;
  if (typeof value === 'number') return value >= 1 && value <= 5 ? 0.95 : 0.2;
  const t = value.trim();
  if (!t || isVagueText(t)) return 0.1;

  switch (field) {
    case 'industry':
      if (!isLikelyIndustryText(t)) return 0.2;
      return isBroadIndustryPhrase(t) ? 0.45 : t.length >= 4 ? 0.85 : 0.35;
    case 'target_customer':
      return /\b(enterprise|smb|mid|b2b|b2c|public|government|operator|fleet|hospital|utility|manufacturer)\b/i.test(t) ? 0.85 : t.length >= 8 ? 0.7 : 0.35;
    case 'customer_problem_solved':
      return t.length >= 10 ? 0.8 : 0.4;
    case 'usp':
      return t.length >= 10 ? 0.8 : 0.45;
    case 'offer':
      if (/^(Product|Service|Platform)$/.test(t)) return 0.92;
      return t.length >= 8 ? 0.8 : 0.45;
    case 'role':
    case 'time_horizon':
    case 'strategic_priority':
    case 'risk_appetite':
      return 0.9;
    default:
      return t.length >= 4 ? 0.75 : 0.35;
  }
}

/** Single-token or very broad industries → ask user to narrow before locking. */
export function isBroadIndustryPhrase(raw: string): boolean {
  const t = textNorm(raw).replace(/[.,]+$/, '');
  if (t.length < 3) return true;
  const broad = new Set([
    'energy',
    'finance',
    'health',
    'healthcare',
    'tech',
    'technology',
    'manufacturing',
    'retail',
    'logistics',
    'transport',
    'government',
    'public sector',
    'services',
  ]);
  if (broad.has(t)) return true;
  if (t.split(/\s+/).length === 1 && t.length <= 10 && !/\d/.test(t)) {
    return broad.has(t);
  }
  return false;
}

export function parseIndustry(raw: string): string | null {
  const t = raw.trim();
  const cleaned = t.replace(/[.,;:]+$/, '');
  if (isInvalidIndustryCandidate(cleaned)) return null;
  const m = t.match(/\b(?:in|within|for)\s+([a-zA-Z][a-zA-Z0-9/&\-\s]{2,})/i);
  if (m) {
    const candidate = m[1].trim().replace(/[.,;:]+$/, '');
    if (isInvalidIndustryCandidate(candidate)) return null;
    return isLikelyIndustryText(candidate) ? candidate : null;
  }
  if (cleaned.length >= 3 && !isVagueText(cleaned) && isLikelyIndustryText(cleaned)) return cleaned;
  return null;
}

/**
 * Blocks obvious gibberish from being accepted as "industry".
 * Single-token industries must look like a known sector keyword.
 */
function isLikelyIndustryText(value: string): boolean {
  const t = textNorm(value).replace(/[.,;:]+$/, '');
  if (!t) return false;
  if (isInvalidIndustryCandidate(value)) return false;
  if (/^[a-z]{3,6}$/.test(t) && !/[aeiou]/.test(t)) return false;
  const words = t.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    if (/^(what|how|why|when|where|give|show|tell)\b/.test(t)) return false;
    return true;
  }

  const knownSingleWord = new Set([
    'automotive',
    'logistics',
    'healthcare',
    'finance',
    'fintech',
    'banking',
    'insurance',
    'retail',
    'manufacturing',
    'energy',
    'utilities',
    'telecom',
    'education',
    'pharma',
    'agriculture',
    'construction',
    'mining',
    'aviation',
    'maritime',
    'defense',
    'government',
    'software',
    'saas',
  ]);
  return knownSingleWord.has(t);
}

export function parseOffer(raw: string): string | null {
  const t0 = raw.trim();
  if (!t0 || isClarificationOrMetaQuestion(t0) || isVagueText(t0)) return null;

  let t = stripOfferConversationalWrappers(t0);

  const bare = canonOfferKeyword(t);
  if (bare) return bare;

  const lettersOnly = textNorm(t).replace(/[^a-z\s]/g, '').trim();
  if (/^(a\s+)?(product|service|platform)s?$/.test(lettersOnly)) {
    const kw = lettersOnly.match(/(product|service|platform)/);
    if (kw) return canonOfferKeyword(kw[1])!;
  }

  const innerFromVerb = t.match(/\b(?:i|we)\s+(?:offer|provide|sell)\s+(.+)$/i);
  if (innerFromVerb) {
    const inner = stripOfferConversationalWrappers(innerFromVerb[1]).replace(/[.]+$/, '');
    const c = canonOfferKeyword(inner);
    if (c) return c;
    if (inner.length >= 3 && inner.length <= 120) return inner;
  }

  const labeled = t.match(
    /\b(?:we offer|we provide|our (?:product|service|platform) is|offering is)\s+(.+)/i
  );
  if (labeled) {
    const inner = stripOfferConversationalWrappers(labeled[1]).replace(/[.]+$/, '');
    const c = canonOfferKeyword(inner);
    if (c) return c;
    if (inner.length >= 3) return inner;
  }

  const trailingType = t.match(/\b(offer|provide|sell)s?\s+(?:a\s+|an\s+|the\s+)?(product|service|platform)s?\s*$/i);
  if (trailingType) {
    const c = canonOfferKeyword(trailingType[2]);
    if (c) return c;
  }

  if (t.length >= 8 && !isVagueText(t)) return t.replace(/[.]+$/, '');
  if (t.length >= 3 && t.length <= 7) {
    const c2 = canonOfferKeyword(t);
    if (c2) return c2;
  }
  return null;
}

export function parseTargetCustomer(raw: string): string | null {
  const t = raw.trim();
  const m = t.match(/\b(?:target(?:ing)?|customers?(?: are| include)?|focus on|for)\s+(.+)/i);
  if (m && m[1].trim().length >= 4) return m[1].trim().replace(/[.]+$/, '');
  return null;
}

export function parseProblemSolved(raw: string): string | null {
  const t = raw.trim();
  const m = t.match(/\b(?:solve|solving|problem(?: is)?|pain point(?: is)?)\s+(.+)/i);
  if (m && m[1].trim().length >= 6) return m[1].trim().replace(/[.]+$/, '');
  return null;
}

export function parseUsp(raw: string): string | null {
  const t = raw.trim();
  const m = t.match(/\b(?:unique|differentiator|different because|advantage(?: is)?)\s+(.+)/i);
  if (m && m[1].trim().length >= 6) return m[1].trim().replace(/[.]+$/, '');
  return null;
}

/** Rich one-liner: "We build AI software for logistics companies" */
export function inferFromBusinessStatement(text: string): Partial<Record<FieldKey, string | number | boolean>> {
  const out: Partial<Record<FieldKey, string | number | boolean>> = {};
  const t = text.trim();
  const lower = textNorm(t);

  const buildFor = t.match(
    /\bwe\s+(?:build|make|develop|sell|provide|offer)\s+(.+?)\s+for\s+(.+?)(?:\.|$)/i
  );
  if (buildFor) {
    const offer = buildFor[1].trim().replace(/[.,]+$/, '');
    const target = buildFor[2].trim().replace(/[.,]+$/, '');
    if (offer.length >= 4) out.offer = offer;
    if (target.length >= 3) out.target_customer = target;
    const role = parseRole(t);
    if (role) out.role = role;
    else if (/\bsoftware|saas|platform|ai\b/i.test(t)) out.role = 'Supplier';
    const ind = parseIndustry(`for ${target}`);
    if (ind && !isBroadIndustryPhrase(ind)) out.industry = ind;
    else if (/\blogistics\b/i.test(t)) out.industry = 'Logistics';
    else if (/\bhealth\b|\bhealthcare\b/i.test(t)) out.industry = 'Healthcare';
    else if (/\bfinance|fintech|banking\b/i.test(t)) out.industry = 'Financial services';
    return out;
  }

  if (!parseRole(t) && /\bsoftware|saas|platform|ai\b/i.test(lower) && /\bfor\b|\bto\b/.test(lower)) {
    out.role = 'Supplier';
  }

  return out;
}

export function setField(
  context: StrategyFormContext,
  key: FieldKey,
  value: string | number | boolean
): StrategyFormContext {
  const next: StrategyFormContext = {
    customer_context: { ...context.customer_context },
    value_proposition: { ...context.value_proposition },
    adoption_readiness_arl: { ...context.adoption_readiness_arl },
  };

  if (key in next.customer_context) {
    (next.customer_context as Record<string, unknown>)[key] = value;
  } else if (key in next.value_proposition) {
    (next.value_proposition as Record<string, unknown>)[key] = value;
  } else {
    (next.adoption_readiness_arl as Record<string, unknown>)[key] = value;
  }

  return next;
}

export function getMissingFields(resolved: Record<FieldKey, boolean>): FieldKey[] {
  return FIELD_ORDER.filter((k) => !resolved[k]);
}

export function allResolved(resolved: Record<FieldKey, boolean>): boolean {
  return getMissingFields(resolved).length === 0;
}

function fieldMentionScore(field: FieldKey, text: string): number {
  const lower = textNorm(text);
  const map: Partial<Record<FieldKey, RegExp>> = {
    industry: /\bindustr(y|ies)|sector|vertical|market\b/,
    time_horizon: /\bhorizon|2030|2028|2035|2040|year|planning\b/,
    strategic_priority: /\bpriorit(y|ies)|focus|growth|cost|esg|safety|productivity\b/,
    risk_appetite: /\brisk|appetite|conservative|aggressive\b/,
    offer: /\boffer|product|service|platform|solution|build|sell|provide\b/,
    target_customer: /\bcustomer|client|buyer|user|fleet|operator\b/,
    customer_problem_solved: /\bproblem|pain|issue|challenge|solve\b/,
    usp: /\bunique|different|advantage|better|vs\b/,
    internal_capabilities_score: /\bcapabilit|maturity|readiness|scale\s*1|1\s*to\s*5|1-5\b/,
    dedicated_team_exists: /\bteam|squad|people|headcount|dedicated\b/,
    budget_available: /\bbudget|fund|funding|allocated|spend\b/,
    role: /\brole|oem|supplier|operator|investor|manufacturer\b/,
  };
  const re = map[field];
  return re && re.test(lower) ? 3 : 0;
}

function dependencyScore(field: FieldKey, resolved: Record<FieldKey, boolean>): number {
  if (field === 'customer_problem_solved' && resolved.offer && !resolved.customer_problem_solved) return 2;
  if (field === 'usp' && resolved.offer && resolved.target_customer && !resolved.usp) return 2;
  if (field === 'target_customer' && resolved.offer && !resolved.target_customer) return 2;
  if (field === 'risk_appetite' && resolved.strategic_priority && !resolved.risk_appetite) return 1;
  return 0;
}

/** Pick the next field to clarify — not a fixed questionnaire order. */
export function chooseNextRelevantField(
  resolved: Record<FieldKey, boolean>,
  lastUserText: string,
  _ctx: StrategyFormContext
): FieldKey | null {
  const missing = getMissingFields(resolved);
  if (!missing.length) return null;

  let best: FieldKey | null = null;
  let bestScore = -1;

  for (const f of missing) {
    let s = fieldMentionScore(f, lastUserText) + dependencyScore(f, resolved);
    if (f === 'industry') s += 1;
    if (f === 'role') s += 0.5;
    if (s > bestScore) {
      bestScore = s;
      best = f;
    }
  }

  if (best && bestScore > 0) return best;

  const sections: SectionKey[] = ['customer_context', 'value_proposition', 'adoption_readiness_arl'];
  const preferredSection = sections
    .map((section) => ({
      section,
      score: FIELD_DEFINITIONS.filter((d) => d.section === section).filter((d) => resolved[d.key]).length,
    }))
    .sort((a, b) => b.score - a.score)[0]?.section;

  return missing.find((k) => FIELD_BY_KEY[k].section === preferredSection) ?? missing[0];
}

/**
 * User is asking about the interview itself (why this question, what it means) rather than answering.
 */
export function isClarificationOrMetaQuestion(text: string): boolean {
  const raw = text.trim();
  if (!raw) return false;
  const t = textNorm(raw);

  if (/^(why|how come|what for|what's the point|how does this help|why does (this|it) matter|why should i|why do you (need|want|ask|care)|what do you mean|can you explain|tell me why|i don't understand|i dont understand|not sure what you're asking|what are you asking|confused here|this is (confusing|unclear))\b/i.test(t))
    return true;
  if (/\b(why|how) (is |does |do )?(this|that|it) (help|matter|useful|important|relevant)\b/.test(t)) return true;
  if (/\bwhat('s| is) (the point|this for)\b/.test(t)) return true;
  if (/\b(can you|could you) (unpack|elaborate|say more)\b/.test(t)) return true;
  // Short non-answers often used to probe the bot
  if (/^(what|huh|why|how)\??$/i.test(t)) return true;
  if (/^(like\s+)?what\s*[?!.]?$/i.test(t)) return true;
  if (/^like\s+what\b/i.test(t)) return true;
  if (/^what\s+do\s+you\s+mean\b/i.test(t)) return true;
  if (/^(say|come)\s+again\b/i.test(t)) return true;

  const looksLikeQuestion =
    raw.endsWith('?') &&
    /^(why|how|what|when|where|who|which|can you|could you|would you|should i|is this|are you|do you|does this)\b/i.test(t);
  if (
    looksLikeQuestion &&
    raw.length < 120 &&
    !/\b(we |our |my |i am|i'm |i’m |selling to|targeting|customers? are|mainly |mid-market|enterprise|smb)\b/i.test(t) &&
    !/\d{4}\b/.test(raw) &&
    !/\b(e\.g\.|for example|such as|we sell|we offer|oem|supplier)\b/i.test(t)
  ) {
    return true;
  }

  if (isTermDefinitionQuestion(raw)) return true;

  return false;
}

/** Warm explanation of why this field matters — use when the user asks meta questions, not as a second full questionnaire prompt. */
export function explainWhyAsking(field: FieldKey, ctx: StrategyFormContext): string {
  const ind = ctx.customer_context.industry ? ` Given you're in ${ctx.customer_context.industry},` : '';
  switch (field) {
    case 'role':
      return `Fair question.${ind} where you sit in the chain changes which risks and partners matter — OEM vs operator vs investor isn’t pedantic; it shapes what “success” even means. Once I know that, the rest of the picture clicks together.`;
    case 'industry':
      return `Totally fair.${ind} norms, regulation, and competition swing wildly by sector, so “strategy” without an industry anchor is guesswork. A short label helps me speak your language instead of generic slides.`;
    case 'time_horizon':
      return `Good ask — horizon decides whether we’re talking quick wins or structural bets.${ind} matching the year to how your leadership actually plans avoids a strategy that sounds smart but doesn’t fit your cadence.`;
    case 'strategic_priority':
      return `ESG means environmental, social, and governance — sustainability, stakeholder expectations, and how you run responsibly (climate, people, oversight).${ind} I’m asking which single headline you optimize for — revenue, cost, ESG, safety, or productivity — because those goals pull in different directions and I don’t want generic advice that ignores your real trade-offs.`;
    case 'risk_appetite':
      return `Useful to ask — “bold” vs “careful” changes which options I’d even bring up.${ind} if I assumed the wrong appetite, I’d sound tone-deaf or reckless.`;
    case 'offer':
      return `I need this in plain words because everything else — customers, pain, differentiation — hangs off what you actually ship.${ind} “Platform” can mean ten different things; your version matters.`;
    case 'target_customer':
      return `Happy to explain.${ind} the same product aimed at enterprises vs SMBs vs public sector is basically a different strategy — pricing, sales motion, and risk all shift. I’m not being nosy; I’m trying to picture who you’re really winning.`;
    case 'customer_problem_solved':
      return `Great question — without the “before” state, any tech or initiative sounds abstract.${ind} the pain you remove is what makes your offer legible to customers and investors. Once we name it, the story holds together.`;
    case 'usp':
      return `I ask because “we’re better” isn’t actionable.${ind} a crisp differentiator tells me what you can defend when someone cheaper or bigger shows up — even a rough answer helps.`;
    case 'internal_capabilities_score':
      return `Execution matters as much as ideas.${ind} a 1 vs a 5 changes whether we talk pilots, hiring, or governance — I’m calibrating recommendations to what you can actually run.`;
    case 'dedicated_team_exists':
      return `Real question — strategy without owners tends to die in slides.${ind} knowing if someone wakes up thinking about this tells me how fast you can move and what kind of support model fits.`;
    case 'budget_available':
      return `I know budgets are sensitive.${ind} “already funded” vs “still building the case” changes whether we talk vendors and timelines or sequencing and proof points — not judging, just scoping.`;
  }
}

/** One short re-ask after a hint, so we don’t repeat the full long prompt every time. */
export function shortReAsk(field: FieldKey, ctx: StrategyFormContext): string {
  const ind = ctx.customer_context.industry;
  switch (field) {
    case 'industry':
      return ind && isBroadIndustryPhrase(ind)
        ? `When you’re ready, could you narrow "${ind}" to a specific niche?`
        : `When you’re ready, which sector should I write down?`;
    case 'role':
      return `When you’re ready — OEM, Supplier, Operator, Investor, or Other: which fits best?`;
    case 'time_horizon':
      return `Pick one horizon when you can: 2028, 2030, 2035, or 2040.`;
    case 'strategic_priority':
      return `When it works for you: Revenue, Cost, ESG, Safety, or Productivity — which one headline?`;
    case 'risk_appetite':
      return `Take your time — should I put you down as low, medium, or high appetite for this kind of bet?`;
    case 'offer':
      return `In a sentence or two, what do you sell or deliver today?`;
    case 'target_customer':
      return `Who are you mainly trying to win — segment, size, or geography is enough to start.`;
    case 'customer_problem_solved':
      return `What’s the painful “before” state your customers have before you?`;
    case 'usp':
      return `What would you say is actually different about you vs the next best option?`;
    case 'internal_capabilities_score':
      return `Give me your internal capabilities score (1-5).`;
    case 'dedicated_team_exists':
      return `Just yes or no — is there a dedicated team on this?`;
    case 'budget_available':
      return `Yes or no — is budget already allocated?`;
  }
}

export function formatParseFailureReply(field: FieldKey, hint: string | undefined, ctx: StrategyFormContext): string {
  if (hint?.trim()) {
    return `${hint.trim()}\n\n${shortReAsk(field, ctx)}`;
  }
  return shortReAsk(field, ctx);
}

export type SmallTalkIntent = 'greeting' | 'thanks' | 'status' | 'farewell';

export function detectSmallTalkIntent(text: string): SmallTalkIntent | null {
  const t = textNorm(text);
  if (!t) return null;
  if (/^(hi|hey|hello|yo|good (morning|afternoon|evening)|salam|hola)\b/.test(t)) return 'greeting';
  if (/^(thanks|thank you|thx|ty)\b/.test(t)) return 'thanks';
  if (/^(how are you|how are u|how's it going|how is it going|what's up|whats up)\b/.test(t)) return 'status';
  if (/^(bye|goodbye|see you|cya|talk later)\b/.test(t)) return 'farewell';
  return null;
}

export function smallTalkReply(intent: SmallTalkIntent, nextPrompt: string): string {
  switch (intent) {
    case 'greeting':
      return `Hey, good to chat with you. ${nextPrompt}`;
    case 'thanks':
      return `Anytime. ${nextPrompt}`;
    case 'status':
      return `Doing well and focused with you on this. ${nextPrompt}`;
    case 'farewell':
      return 'Got you. Ping me anytime and we can continue from here.';
  }
}

export function generateConversationalPrompt(field: FieldKey, ctx: StrategyFormContext): string {
  const ind = ctx.customer_context.industry;

  switch (field) {
    case 'industry':
      if (ind && isBroadIndustryPhrase(ind)) {
        return `You mentioned "${ind}" — could you narrow that a bit? For example: renewable energy vs oil & gas vs utilities, or a specific niche you play in.`;
      }
      return `Which industry or sector should I anchor this in? A short phrase is enough (for example: automotive logistics, grid utilities, hospital systems).`;
    case 'role':
      return `How would you describe your position in the value chain — are you closer to manufacturing an end product, supplying components or software, operating assets, investing, or something else?`;
    case 'time_horizon':
      return `When you think about strategic bets, which planning horizon fits best: 2028, 2030, 2035, or 2040?`;
    case 'strategic_priority':
      return `If you had to pick one headline priority for the next few years, is it more about revenue growth, cost efficiency, ESG outcomes, safety, or productivity?`;
    case 'risk_appetite':
      return `For initiatives like this, is your organization more conservative, balanced, or willing to take bigger bets?`;
    case 'offer':
      return `In plain language, what do you actually sell or deliver today?`;
    case 'target_customer':
      return `Who are you mainly trying to win as customers — think segment, company size, or geography; rough is fine.`;
    case 'customer_problem_solved':
      return `What is the concrete pain you remove for them — the “before” state you fix?`;
    case 'usp':
      return `What would customers say is genuinely different about you versus the next best alternative?`;
    case 'internal_capabilities_score':
      return `What is your internal capabilities score? (1-5)`;
    case 'dedicated_team_exists':
      return `Do you already have a dedicated team assigned to drive this forward? A simple yes or no works.`;
    case 'budget_available':
      return `Is there budget already allocated, or is funding still being shaped?`;
  }
}

export function vagueFollowUp(field: FieldKey, ctx: StrategyFormContext): string {
  const bits: string[] = [];
  if (ctx.customer_context.industry) bits.push(`industry: ${ctx.customer_context.industry}`);
  if (ctx.customer_context.role) bits.push(`role angle: ${ctx.customer_context.role}`);
  const hint = bits.length ? ` From what you have shared (${bits.join('; ')}), pick the closest fit you can.` : '';
  switch (field) {
    case 'strategic_priority':
      return `Totally fine to be unsure.${hint} If you had to lean one way, would it be Revenue, Cost, ESG, Safety, or Productivity?`;
    case 'risk_appetite':
      return `No problem.${hint} Would you describe your tolerance as low, medium, or high for this kind of initiative?`;
    case 'time_horizon':
      return `We can keep it simple.${hint} Which horizon should I use: 2028, 2030, 2035, or 2040?`;
    case 'role':
      return `Let me help narrow it.${hint} Are you closest to OEM, Supplier, Operator, Investor, or Other?`;
    default:
      return `Take your time.${hint} A bit more detail will help me lock this in accurately.`;
  }
}

/** Turn model-extracted values into user-shaped text for `tryParseField` validation. */
export function probeTextForTryParse(field: FieldKey, value: string | number | boolean): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') {
    if (field === 'dedicated_team_exists' || field === 'budget_available') return value ? 'yes' : 'no';
  }
  return String(value);
}

/** Reject ambiguous model output before writing into context. */
export function validateExtractedField(
  field: FieldKey,
  rawValue: string | number | boolean,
  ctx: StrategyFormContext
): { ok: true; value: string | number | boolean } | { ok: false } {
  const probe = probeTextForTryParse(field, rawValue);
  const parsed = tryParseField(field, probe, ctx);
  if (!parsed.ok || parsed.value === undefined) return { ok: false };
  return { ok: true, value: parsed.value };
}

export function tryParseField(
  field: FieldKey,
  text: string,
  ctx: StrategyFormContext
): { ok: boolean; value?: string | number | boolean; hint?: string } {
  const def = FIELD_BY_KEY[field];
  const trimmed = text.trim();

  if (isVagueText(trimmed) && def.type !== 'boolean') {
    return { ok: false, hint: vagueFollowUp(field, ctx) };
  }

  if (
    (def.type === 'text' || def.type === 'category' || def.type === 'boolean') &&
    isClarificationOrMetaQuestion(trimmed)
  ) {
    return { ok: false };
  }

  if (def.type === 'text') {
    if (trimmed.length < 3 || isVagueText(trimmed)) {
      return {
        ok: false,
        hint: `I’d love a bit more to go on for ${def.label.toLowerCase()} — even a rough take is fine.`,
      };
    }
    if (field === 'industry') {
      const lockedBroadIndustry = ctx.customer_context.industry.trim();
      const v = parseIndustry(trimmed);
      if (!v) {
        if (lockedBroadIndustry && isBroadIndustryPhrase(lockedBroadIndustry)) {
          return {
            ok: false,
            hint: `We are still narrowing "${lockedBroadIndustry}". Could you be more specific — for example renewable energy, oil & gas, or utilities?`,
          };
        }
        return {
          ok: false,
          hint: 'Could you name the industry more concretely — for example automotive, logistics, utilities, or healthcare?',
        };
      }
      if (isBroadIndustryPhrase(v)) {
        return {
          ok: false,
          hint: `For "${v}", could you specify — for example renewable energy, oil & gas, or utilities? A short phrase is enough.`,
        };
      }
      return { ok: true, value: v };
    }
    if (field === 'offer') {
      const v = parseOffer(trimmed);
      if (!v) {
        return { ok: false, hint: 'Could you describe what you offer in one clear sentence — what someone would actually buy?' };
      }
      return { ok: true, value: v };
    }
    if (field === 'target_customer') {
      if (isClarificationOrMetaQuestion(trimmed) || isConversationNavigatorText(trimmed)) return { ok: false };
      const v = parseTargetCustomer(trimmed) ?? trimmed;
      if (isClarificationOrMetaQuestion(v) || isConversationNavigatorText(v)) return { ok: false };
      if (v.length < 4) {
        return { ok: false, hint: 'I’m trying to picture the buyer or segment — even something loose like “mid-size logistics firms” helps.' };
      }
      return { ok: true, value: v };
    }
    if (field === 'customer_problem_solved') {
      if (isConversationNavigatorText(trimmed)) return { ok: false };
      const v = parseProblemSolved(trimmed) ?? trimmed;
      if (isConversationNavigatorText(v)) return { ok: false };
      if (v.length < 6) {
        return { ok: false, hint: 'What pain or inefficiency do you remove for them — one concrete sentence helps.' };
      }
      return { ok: true, value: v };
    }
    if (field === 'usp') {
      if (isConversationNavigatorText(trimmed)) return { ok: false };
      const v = parseUsp(trimmed) ?? trimmed;
      if (isConversationNavigatorText(v)) return { ok: false };
      if (v.length < 6) {
        return { ok: false, hint: 'What is the clearest differentiator versus alternatives?' };
      }
      return { ok: true, value: v };
    }
    return { ok: true, value: trimmed };
  }

  if (field === 'role') {
    const v = parseRole(trimmed);
    if (!v) {
      return {
        ok: false,
        hint: 'I am not sure how to map that yet. Are you closer to an OEM, Supplier, Operator, Investor, or Other in the value chain?',
      };
    }
    return { ok: true, value: v };
  }

  if (field === 'time_horizon') {
    const v = parseTimeHorizon(trimmed);
    if (!v) {
      return {
        ok: false,
        hint: 'Which planning horizon should I record: 2028, 2030, 2035, or 2040?',
      };
    }
    return { ok: true, value: v };
  }

  if (field === 'strategic_priority') {
    const v = parseStrategicPriority(trimmed);
    if (!v) {
      return {
        ok: false,
        hint: 'Which single label fits best: Revenue, Cost, ESG, Safety, or Productivity?',
      };
    }
    return { ok: true, value: v };
  }

  if (field === 'risk_appetite') {
    const v = parseRiskAppetite(trimmed);
    if (!v) {
      return {
        ok: false,
        hint: 'Should I record risk appetite as low, medium, or high?',
      };
    }
    return { ok: true, value: v };
  }

  if (field === 'internal_capabilities_score') {
    const v = parseCapabilityScore(trimmed);
    if (!v) return { ok: false, hint: 'Please give a whole number from 1 to 5 for internal execution capability.' };
    return { ok: true, value: v };
  }

  if (field === 'dedicated_team_exists' || field === 'budget_available') {
    if (
      field === 'budget_available' &&
      /\b(\d+([.,]\d+)?\s?(k|m|b|thousand|million|billion)?\s?(usd|eur|euro|euros|\$|£|gbp|aed|sar)?)\b/i.test(trimmed)
    ) {
      return { ok: true, value: true };
    }
    const v = parseBoolean(trimmed);
    if (v == null) return { ok: false, hint: 'A simple yes or no works best here.' };
    return { ok: true, value: v };
  }

  return { ok: false, hint: 'Please clarify that point.' };
}

export function extractOpportunistic(
  text: string,
  resolved: Record<FieldKey, boolean>
): Partial<Record<FieldKey, string | number | boolean>> {
  const out: Partial<Record<FieldKey, string | number | boolean>> = {};

  const rich = inferFromBusinessStatement(text);
  for (const [k, v] of Object.entries(rich) as [FieldKey, string | number | boolean][]) {
    if (!resolved[k]) out[k] = v;
  }

  if (!resolved.role) {
    const v = parseRole(text);
    if (v) out.role = v;
  }
  if (!resolved.time_horizon) {
    const v = parseTimeHorizon(text);
    if (v) out.time_horizon = v;
  }
  if (!resolved.strategic_priority) {
    const v = parseStrategicPriority(text);
    if (v) out.strategic_priority = v;
  }
  if (!resolved.risk_appetite) {
    const v = parseRiskAppetite(text);
    if (v) out.risk_appetite = v;
  }
  if (!resolved.internal_capabilities_score) {
    const v = parseCapabilityScore(text);
    if (v) out.internal_capabilities_score = v;
  }
  if (!resolved.industry) {
    const v = parseIndustry(text);
    if (v && !isBroadIndustryPhrase(v)) out.industry = v;
  }
  if (!resolved.offer) {
    const v = parseOffer(text);
    if (v) out.offer = v;
  }
  if (!resolved.target_customer) {
    const v = parseTargetCustomer(text);
    if (v) out.target_customer = v;
  }
  if (!resolved.customer_problem_solved) {
    const v = parseProblemSolved(text);
    if (v) out.customer_problem_solved = v;
  }
  if (!resolved.usp) {
    const v = parseUsp(text);
    if (v) out.usp = v;
  }

  const lower = textNorm(text);
  if (!resolved.dedicated_team_exists && /team|squad|staff|people assigned/.test(lower)) {
    const v = parseBoolean(text);
    if (v != null) out.dedicated_team_exists = v;
  }
  if (!resolved.budget_available && /budget|fund|funding|allocated|capital/.test(lower)) {
    const v = parseBoolean(text);
    if (v != null) out.budget_available = v;
  }

  return out;
}

export function isAffirmation(text: string): boolean {
  const t = textNorm(text);
  return /^(yes|yep|yeah|correct|confirm|looks good|that works|ok|okay|sure|proceed|go ahead|let'?s do it|let'?s move on|move on|nothing to add|no more|all good|ready)\b/.test(t);
}

export function isNegationOrEdit(text: string): boolean {
  const t = textNorm(text);
  return /^(no|not quite|change|edit|wrong|fix|update)\b/.test(t);
}
