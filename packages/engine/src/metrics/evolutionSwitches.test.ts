import { describe, expect, it } from 'vitest';

import { EVOLUTION_SWITCHES } from '@abacus/data/schema/evolutionTriggers';

import { add, mod } from '@/testing/build';
import { attackOf, simulateBuild } from '@/testing/metrics';

/** A fight of the test rifle, 2 shots a second for 5 s with a reload, and a buff on the trigger. */
const stacksIn = (trigger: string, all: 'on' | 'off') => {
  const condition = { trigger, target: 'self', stacks: { max: 3, perTrigger: 1, decay: 'one' } };
  const { trace } = simulateBuild({
    modules: [mod('evolution', [add('damage.base', 1, { condition })])],
    attacks: [attackOf('normal', { fireRate: 2, statusChance: 0 })],
    weaponChange: { ammo: { magazine: 4, maxAmmo: 540, reloadStyle: 'magazine', reloadTime: 1 } },
    build: { conditionals: { all, overrides: [] } },
    scenario: { duration: 5, aim: { head: 1, body: 0 } },
  });
  return new Set(trace.map(({ switches = [] }) => switches[0]?.stacks));
};

describe('an evolution’s switch, in a fight (BIBLE §13, ABA-484)', () => {
  it.each(EVOLUTION_SWITCHES)('%s stays as set, whatever the fight meets', (trigger) => {
    expect(stacksIn(trigger, 'on')).toEqual(new Set([3]));
    expect(stacksIn(trigger, 'off')).toEqual(new Set([0]));
  });

  it('but a reload from empty, which every reload of a fight is, earns its stacks', () => {
    expect(stacksIn('onReloadFromEmpty', 'off')).toEqual(new Set([0, 1]));
  });
});
