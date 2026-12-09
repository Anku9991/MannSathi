import en from '@/i18n/en.json';
import hi from '@/i18n/hi.json';

type Tree = { [k: string]: string | Tree };
const keys = (o: Tree, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [prefix + k] : keys(v, `${prefix}${k}.`)));
const vars = (s: string) => (s.match(/{{\s*\w+\s*}}/g) ?? []).sort();

describe('translations', () => {
  it('English and Hindi have exactly the same keys', () => {
    expect(keys(hi as Tree).sort()).toEqual(keys(en as Tree).sort());
  });

  it('use the same {{variables}}', () => {
    const get = (o: Tree, path: string) =>
      path.split('.').reduce<Tree | string>((a, k) => (a as Tree)[k]!, o) as string;
    for (const k of keys(en as Tree)) {
      expect([k, vars(get(hi as Tree, k))]).toEqual([k, vars(get(en as Tree, k))]);
    }
  });

  it('have no empty strings', () => {
    const get = (o: Tree, path: string) =>
      path.split('.').reduce<Tree | string>((a, k) => (a as Tree)[k]!, o) as string;
    for (const k of keys(en as Tree)) {
      expect(get(en as Tree, k).trim().length).toBeGreaterThan(0);
      expect(get(hi as Tree, k).trim().length).toBeGreaterThan(0);
    }
  });
});
