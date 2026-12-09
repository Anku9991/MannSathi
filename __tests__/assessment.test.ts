import {
  ASSESSMENT_QUESTIONS,
  PSYCHIATRY_REDIRECT_THRESHOLD,
  evaluateAssessment,
  generateOpdToken,
  isValidPhone,
  type AssessmentAnswers,
} from '@/logic/assessment';

function makeAnswers(points: number[]): AssessmentAnswers {
  return ASSESSMENT_QUESTIONS.reduce((acc, q, idx) => {
    acc[q.id] = points[idx] ?? 0;
    return acc;
  }, {} as AssessmentAnswers);
}

describe('hospital mental health assessment scoring', () => {
  it('scores 100 when all answers are optimal (3 points each)', () => {
    const res = evaluateAssessment(makeAnswers([3, 3, 3, 3, 3, 3, 3, 3]));
    expect(res.score).toBe(100);
    expect(res.band).toBe('thriving');
    expect(res.needsPsychiatryConsult).toBe(false);
    expect(res.focusAreas).toEqual([]);
  });

  it('scores 0 and flags priority Psychiatry consult when all answers are 0', () => {
    const res = evaluateAssessment(makeAnswers([0, 0, 0, 0, 0, 0, 0, 0]));
    expect(res.score).toBe(0);
    expect(res.band).toBe('prioritySupport');
    expect(res.needsPsychiatryConsult).toBe(true);
    expect(res.focusAreas).toHaveLength(3);
  });

  it('redirects to Psychiatry consultation strictly when score is below 70', () => {
    expect(PSYCHIATRY_REDIRECT_THRESHOLD).toBe(70);

    // 17 / 24 = 70.83 -> 71 (>= 70, no forced redirect)
    const above = evaluateAssessment(makeAnswers([3, 2, 2, 2, 2, 2, 2, 2]));
    expect(above.score).toBe(71);
    expect(above.band).toBe('steady');
    expect(above.needsPsychiatryConsult).toBe(false);

    // 16 / 24 = 66.67 -> 67 (< 70, direct Psychiatry redirect)
    const below = evaluateAssessment(makeAnswers([2, 2, 2, 2, 2, 2, 2, 2]));
    expect(below.score).toBe(67);
    expect(below.band).toBe('needsSupport');
    expect(below.needsPsychiatryConsult).toBe(true);
  });

  it('identifies lowest-scoring domains in focusAreas', () => {
    // moodAndOutlook: q1=3, q2=3, q8=3 -> 100%
    // calmAndStress: q3=0, q7=0 -> 0%
    // sleepAndEnergy: q4=1, q5=1, q6=1 -> 33%
    const res = evaluateAssessment(makeAnswers([3, 3, 0, 1, 1, 1, 0, 3]));
    expect(res.domains.moodAndOutlook).toBe(100);
    expect(res.domains.calmAndStress).toBe(0);
    expect(res.domains.sleepAndEnergy).toBe(33);
    expect(res.focusAreas).toEqual(['calmAndStress', 'sleepAndEnergy']);
  });

  it('generates PSY-XXXX OPD tokens and validates phone numbers', () => {
    expect(generateOpdToken(4821)).toBe('PSY-5821');
    expect(generateOpdToken(0)).toMatch(/^PSY-\d{4}$/);

    expect(isValidPhone('9876543210')).toBe(true);
    expect(isValidPhone('+91 98765 43210')).toBe(true);
    expect(isValidPhone('12345')).toBe(false);
  });
});
