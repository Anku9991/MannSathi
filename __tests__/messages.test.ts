import * as messages from '@/content/messages';
import en from '@/i18n/en.json';
import hi from '@/i18n/hi.json';

type Node = unknown;
const collect = (n: Node, out: string[] = []): string[] => {
  if (typeof n === 'string') out.push(n);
  else if (n && typeof n === 'object') Object.values(n).forEach((v) => collect(v, out));
  return out;
};

const all = [...collect(messages), ...collect(en), ...collect(hi)];

describe('supportive copy', () => {
  it('contains no diagnosis or clinical-claim language', () => {
    const banned = [
      /you (have|are suffering from|suffer from)/i,
      /\bdepress(ion|ed)\b/i,
      /\bdisorder\b/i,
      /\bdiagnos(e|is|ed)\b(?! tool)/i,
      /\bcure[sd]?\b/i,
      /\btreat(s|ment)?\b/i,
      /अवसाद/,
      /डिप्रेशन/,
      /बीमारी/,
      /इलाज/,
    ];
    for (const s of all) for (const b of banned) expect([s, b.test(s)]).toEqual([s, false]);
  });

  it('every bilingual message has both languages filled', () => {
    const check = (n: Node) => {
      if (n && typeof n === 'object') {
        const o = n as Record<string, unknown>;
        if ('en' in o && 'hi' in o && typeof o.en === 'string') {
          expect((o.en as string).length).toBeGreaterThan(0);
          expect((o.hi as string).length).toBeGreaterThan(0);
        } else Object.values(o).forEach(check);
      }
    };
    check(messages);
  });
});
