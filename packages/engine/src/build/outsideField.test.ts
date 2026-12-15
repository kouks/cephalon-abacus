import { describe, expect, it } from 'vitest';

import { add, makeLibrary, makeScenario, mod, when } from '@/testing/build';
import { DEFAULT_ASSUMPTIONS, watched } from '@/assumptions';

import { collectEffects } from './collectEffects';

const FIELD = mod('field', [
  add('enemy.damage', 1),
  add('enemy.damage', 2, when('whileOutsideField')),
]);

const collected = (outsideFieldTriples: boolean) =>
  collectEffects(makeScenario([{ moduleId: 'field' }]), makeLibrary([FIELD]), {
    ...DEFAULT_ASSUMPTIONS,
    outsideFieldTriples,
  });

describe('a bullet from outside a field (T-123, ABA-393)', () => {
  it('takes the field’s own bonus for it, as a switch', () => {
    const { effects, conditionals } = collected(true);
    expect(effects.map(({ value }) => value)).toEqual([1, 2]);
    expect(conditionals.map(({ key }) => key)).toEqual(['field whileOutsideField']);
  });

  it('takes none of its own if the field steers it to the head instead (T-129)', () => {
    expect(collected(false).effects.map(({ value }) => value)).toEqual([1]);
  });

  it('reads outsideFieldTriples only where a field has such a bonus', () => {
    const library = makeLibrary([mod('plain', [add('enemy.damage', 1)]), FIELD]);
    const readBy = (moduleId: string) => {
      const { all, read } = watched({});
      collectEffects(makeScenario([{ moduleId }]), library, all);
      return read().includes('outsideFieldTriples');
    };
    expect([readBy('plain'), readBy('field')]).toEqual([false, true]);
  });
});
