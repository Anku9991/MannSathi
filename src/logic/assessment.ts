/**
 * Pure mental wellbeing screening logic (0–100 score) for hospital reception / kiosk use.
 * Scores below 70 trigger a direct recommendation and redirect to Psychiatry consultation.
 * This is a wellbeing screening helper, not a diagnostic tool.
 */

export const PSYCHIATRY_REDIRECT_THRESHOLD = 70;

export type QuestionId =
  | 'q1_mood'
  | 'q2_interest'
  | 'q3_calm'
  | 'q4_sleep'
  | 'q5_energy'
  | 'q6_focus'
  | 'q7_overwhelm'
  | 'q8_support';

export type ScoreBand = 'thriving' | 'steady' | 'needsSupport' | 'prioritySupport';

export type AssessmentDomain = 'moodAndOutlook' | 'calmAndStress' | 'sleepAndEnergy';

export interface QuestionDef {
  id: QuestionId;
  domain: AssessmentDomain;
}

/** Ordered list of the 8 screening questions. Each answer contributes 0..3 wellbeing points. */
export const ASSESSMENT_QUESTIONS: readonly QuestionDef[] = [
  { id: 'q1_mood', domain: 'moodAndOutlook' },
  { id: 'q2_interest', domain: 'moodAndOutlook' },
  { id: 'q3_calm', domain: 'calmAndStress' },
  { id: 'q4_sleep', domain: 'sleepAndEnergy' },
  { id: 'q5_energy', domain: 'sleepAndEnergy' },
  { id: 'q6_focus', domain: 'sleepAndEnergy' },
  { id: 'q7_overwhelm', domain: 'calmAndStress' },
  { id: 'q8_support', domain: 'moodAndOutlook' },
] as const;

/** Point options shown on each question card (3 = healthiest, 0 = highest strain). */
export const ANSWER_POINTS = [3, 2, 1, 0] as const;

export type AssessmentAnswers = Record<QuestionId, number>;

export interface AssessmentEvaluation {
  score: number;
  band: ScoreBand;
  needsPsychiatryConsult: boolean;
  domains: Record<AssessmentDomain, number>;
  focusAreas: AssessmentDomain[];
}

function clampPoints(v: number | undefined): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return 0;
  return Math.max(0, Math.min(3, Math.round(v)));
}

function domainScore(answers: AssessmentAnswers, domain: AssessmentDomain): number {
  const qs = ASSESSMENT_QUESTIONS.filter((q) => q.domain === domain);
  const max = qs.length * 3;
  const total = qs.reduce((sum, q) => sum + clampPoints(answers[q.id]), 0);
  return Math.round((total / max) * 100);
}

/**
 * Evaluates all 8 screening answers into a 0–100 wellbeing score.
 * Any score strictly below 70 sets `needsPsychiatryConsult: true`.
 */
export function evaluateAssessment(answers: AssessmentAnswers): AssessmentEvaluation {
  const maxTotal = ASSESSMENT_QUESTIONS.length * 3;
  const total = ASSESSMENT_QUESTIONS.reduce((sum, q) => sum + clampPoints(answers[q.id]), 0);
  const score = Math.round((total / maxTotal) * 100);

  const domains: Record<AssessmentDomain, number> = {
    moodAndOutlook: domainScore(answers, 'moodAndOutlook'),
    calmAndStress: domainScore(answers, 'calmAndStress'),
    sleepAndEnergy: domainScore(answers, 'sleepAndEnergy'),
  };

  const band: ScoreBand =
    score >= 85 ? 'thriving' : score >= PSYCHIATRY_REDIRECT_THRESHOLD ? 'steady' : score >= 45 ? 'needsSupport' : 'prioritySupport';

  const focusAreas = (Object.entries(domains) as [AssessmentDomain, number][])
    .filter(([, val]) => val < PSYCHIATRY_REDIRECT_THRESHOLD)
    .sort((a, b) => a[1] - b[1])
    .map(([key]) => key);

  return {
    score,
    band,
    needsPsychiatryConsult: score < PSYCHIATRY_REDIRECT_THRESHOLD,
    domains,
    focusAreas,
  };
}

/** Generates a readable Psychiatry OPD token (e.g. PSY-4821). */
export function generateOpdToken(seed = Date.now()): string {
  const num = 1000 + (Math.abs(seed) % 9000);
  return `PSY-${num}`;
}

/** Validates basic 10-digit mobile/phone input (ignores spaces, dashes, +91). */
export function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}
