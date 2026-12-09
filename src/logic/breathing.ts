/**
 * Breathing patterns and timing. Pure functions; the screen asks "where are we at time t?".
 */
export type PhaseKind = 'inhale' | 'hold' | 'exhale' | 'rest';
export interface Phase {
  kind: PhaseKind;
  seconds: number;
}
export type PatternId = 'calm' | 'box' | 'relax';

export interface Pattern {
  id: PatternId;
  phases: Phase[];
}

export const PATTERNS: Record<PatternId, Pattern> = {
  /** 4-4: even breathing */
  calm: {
    id: 'calm',
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'exhale', seconds: 4 },
    ],
  },
  /** Box breathing: 4-4-4-4 */
  box: {
    id: 'box',
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 4 },
      { kind: 'exhale', seconds: 4 },
      { kind: 'rest', seconds: 4 },
    ],
  },
  /** 4-7-8: long exhale */
  relax: {
    id: 'relax',
    phases: [
      { kind: 'inhale', seconds: 4 },
      { kind: 'hold', seconds: 7 },
      { kind: 'exhale', seconds: 8 },
    ],
  },
};

export const SESSION_MINUTES = [1, 2, 5] as const;
export type SessionMinutes = (typeof SESSION_MINUTES)[number];

export const cycleSeconds = (p: Pattern) => p.phases.reduce((s, ph) => s + ph.seconds, 0);

/** Whole cycles that best fit the chosen minutes (at least one), so a session never stops mid-breath. */
export function sessionCycles(p: Pattern, minutes: number): number {
  return Math.max(1, Math.round((minutes * 60) / cycleSeconds(p)));
}

export const sessionSeconds = (p: Pattern, minutes: number) => sessionCycles(p, minutes) * cycleSeconds(p);

export interface PhaseState {
  done: boolean;
  cycle: number;
  phaseIndex: number;
  phase: Phase;
  /** seconds into the current phase */
  phaseElapsed: number;
  /** whole seconds left in the phase, for the on-screen count (counts down to 1) */
  countdown: number;
  /** 0..1 progress through the whole session */
  progress: number;
}

export function phaseAt(p: Pattern, minutes: number, elapsed: number): PhaseState {
  const total = sessionSeconds(p, minutes);
  const cycleLen = cycleSeconds(p);
  const t = Math.max(0, Math.min(elapsed, total));
  const done = elapsed >= total;
  const cycle = Math.min(Math.floor(t / cycleLen), sessionCycles(p, minutes) - 1);
  let within = t - cycle * cycleLen;
  let phaseIndex = 0;
  while (phaseIndex < p.phases.length - 1 && within >= p.phases[phaseIndex]!.seconds) {
    within -= p.phases[phaseIndex]!.seconds;
    phaseIndex += 1;
  }
  const phase = p.phases[phaseIndex]!;
  return {
    done,
    cycle,
    phaseIndex,
    phase,
    phaseElapsed: within,
    countdown: Math.max(1, Math.ceil(phase.seconds - within - 1e-9)),
    progress: total ? t / total : 1,
  };
}

/** Target circle scale for each phase: grow on inhale, stay full on hold, shrink on exhale, stay small on rest. */
export function targetScale(kind: PhaseKind): number {
  return kind === 'inhale' || kind === 'hold' ? 1 : 0.55;
}
