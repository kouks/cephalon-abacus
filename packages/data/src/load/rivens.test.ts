import { describe, expect, it } from 'vitest';

import { libraryFile, referenceFiles } from '@/testing/fixtures';

import { formatError } from './libraryError';
import { loadLibrary } from './loadLibrary';

const damage = {
  id: 'damage',
  name: 'Damage',
  source: 'https://wiki.warframe.com/w/Riven_Mods?oldid=2828752',
  gameVersion: '44.1.4.1',
  prefix: 'Visi',
  suffix: 'Ata',
  coefficients: { rifle: 0.0183333 },
};

const errorsOf = (...items: readonly object[]) => {
  const result = loadLibrary([...referenceFiles, libraryFile('rivens.json', ...items)]);
  return result.ok ? [] : result.errors.map(formatError);
};

describe('rivens.json (ABA-342)', () => {
  it('is optional: a library without it has no riven stats', () => {
    const result = loadLibrary(referenceFiles);
    expect(result.ok && result.library.rivens.size).toBe(0);
  });

  it('has every stat RIVEN_STATS has, where the library has it', () => {
    const errors = errorsOf(damage);
    expect(errors).toHaveLength(51);
    expect(errors).toContain('rivens.json: No riven stat "multishot" (riven/rivenStats.ts)');
  });

  it('has only stats RIVEN_STATS has, with name parts as the page writes them', () => {
    const errors = errorsOf({ ...damage, id: 'luck' }, { ...damage, prefix: 'visi' });
    expect(errors.filter((error) => !error.includes('No riven stat'))).toEqual([
      expect.stringMatching(/^rivens\.json: items\[0\]\.id: /),
      'rivens.json: items[1].prefix: Expected a capitalised word, e.g. "Visi"',
    ]);
  });
});
