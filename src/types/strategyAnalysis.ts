/**
 * Form / assessment context sent to n8n (matches App state shape).
 */
export interface StrategyFormContext {
  customer_context: {
    role: string;
    industry: string;
    time_horizon: string;
    strategic_priority: string;
    risk_appetite: string;
  };
  value_proposition: {
    offer: string;
    target_customer: string;
    customer_problem_solved: string;
    usp: string;
  };
  adoption_readiness_arl: {
    internal_capabilities_score: number;
    dedicated_team_exists: boolean;
    budget_available: boolean;
  };
}

export type StrategyRecommendation = 'ACT' | 'THINK' | 'WATCH';

/**
 * Five analysis fields returned inside the webhook `result` object.
 */
export interface StrategyAnalysisResult {
  summary: string;
  relevance: string;
  strategic_fit: string;
  readiness_fit: string;
  recommendation: StrategyRecommendation;
}

/**
 * Wire shape from n8n "Respond to Webhook" (and similar): analysis lives under `result`.
 */
export interface StrategyAnalysisResponse {
  result: StrategyAnalysisResult;
}
