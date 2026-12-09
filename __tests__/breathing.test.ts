import { PATTERNS, cycleSeconds, phaseAt, sessionCycles, sessionSeconds } from '@/logic/breathing';

describe('breathing patterns', () => {
  it('have the expected cycle lengths', () => {
    expect(cycleSeconds(PATTERNS.calm)).toBe(8);
    expect(cycleSeconds(PATTERNS.box)).toBe(16);
    expect(cycleSeconds(PATTERNS.relax)).toBe(19);
  });

  it('fit whole cycles into the chosen minutes', () => {
    expect(sessionCycles(PATTERNS.calm, 1)).toBe(8); // 64 s ≈ 1 min
    expect(sessionCycles(PATTERNS.relax, 1)).toBe(3); // 57 s
    expect(sessionCycles(PATTERNS.box, 5)).toBe(19); // 304 s
    expect(sessionSeconds(PATTERNS.relax, 2)).toBe(6 * 19);
  });

  it('walks through 4-7-8 phases at the right times', () => {
    const p = PATTERNS.relax;
    expect(phaseAt(p, 1, 0).phase.kind).toBe('inhale');
    expect(phaseAt(p, 1, 0).countdown).toBe(4);
    expect(phaseAt(p, 1, 3.5).countdown).toBe(1);
    expect(phaseAt(p, 1, 4).phase.kind).toBe('hold');
    expect(phaseAt(p, 1, 4).countdown).toBe(7);
    expect(phaseAt(p, 1, 11).phase.kind).toBe('exhale');
    expect(phaseAt(p, 1, 18.9).phase.kind).toBe('exhale');
    expect(phaseAt(p, 1, 19).phase.kind).toBe('inhale');
    expect(phaseAt(p, 1, 19).cycle).toBe(1);
  });

  it('box breathing has a resting hold after exhale', () => {
    expect(phaseAt(PATTERNS.box, 1, 12.5).phase.kind).toBe('rest');
  });

  it('finishes exactly at the end of the last cycle', () => {
    const total = sessionSeconds(PATTERNS.calm, 1);
    expect(phaseAt(PATTERNS.calm, 1, total - 0.01).done).toBe(false);
    const end = phaseAt(PATTERNS.calm, 1, total);
    expect(end.done).toBe(true);
    expect(end.progress).toBe(1);
  });
});
