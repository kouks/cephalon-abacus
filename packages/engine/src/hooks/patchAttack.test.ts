import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';
import { attackSchema } from '@abacus/data/schema/attack';
import { weapon } from '@abacus/data/testing/fixtures';

import { mod } from '@/testing/build';
import { measureBuild } from '@/testing/metrics';

import { patchAttack, unknownHooks } from './patchAttack';
import type { Hook } from './registry';

const base = attackSchema.parse(must(weapon.attacks[0], 'the test rifle has an attack'));

/** A hook that fires one more pellet each shot since the reload, and one that changes nothing. */
const registry = new Map<string, Hook>([
  ['test.more', { patchAttack: ({ shot = 0 }, given) => ({ ...given, multishot: shot + 1 }) }],
  ['test.same', { patchAttack: (_, given) => given }],
]);

describe('patchAttack (BIBLE §14)', () => {
  it('gives the attack each hook patches, and names what it changed', () => {
    const ids = ['test.more', 'test.same', 'test.missing'];
    const { attack: patched, patched: by } = patchAttack(
      { ...base, multishot: 1 },
      { ids, context: { shot: 2 } },
      registry,
    );
    expect(patched.multishot).toBe(3);
    expect(by).toEqual([{ id: 'test.more', fields: ['multishot'] }]);
  });

  it('changes nothing with no hooks', () => {
    const { attack: patched, patched: by } = patchAttack(base, { ids: [], context: {} }, registry);
    expect(patched).toBe(base);
    expect(by).toEqual([]);
  });

  it('knows the hooks the registry lacks', () => {
    expect(unknownHooks(['test.more', 'test.missing'], registry)).toEqual(['test.missing']);
  });
});

describe('a hook nobody wrote', () => {
  it('warns, for the weapon’s and a module’s', () => {
    const { warnings } = measureBuild({
      modules: [mod('odd', [], { hooks: ['mod.odd.thing'] })],
      weaponChange: { perkHooks: ['weapon.odd.thing'] },
    });
    expect(warnings).toEqual(
      expect.arrayContaining([
        { code: 'unknownHook', hookId: 'weapon.odd.thing' },
        { code: 'unknownHook', hookId: 'mod.odd.thing' },
      ]),
    );
  });
});
