import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import { buildAttack } from '@/build/buildAttack';
import { makeLoadout } from '@/build/loadout';
import type { Defence } from '@/resolve/defence';
import type { PulseStack } from '@/resolve/dot/pulsesOf';

import { enemyDots } from './enemyDots';
import { firingModes } from './firingModes';

type Making = {
  readonly library: Library;
  readonly assumptions: Partial<Assumptions>;
  readonly defence: Pick<Defence, 'left'>;
};

/**
 * The DoT stacks a scenario puts on the enemy, as `enemyDots` keeps them, each of another build's with
 * that build's attack on the same enemy and mission, to seed it and lend it its bonuses (T-13).
 */
export const dotsOnEnemy = (scenario: Scenario, { library, assumptions, defence }: Making) => {
  const stated = enemyDots(scenario.enemy, library, defence);
  const dots = stated.dots.map((stack): PulseStack => {
    const { build } = stack;
    if (build === undefined) return stack;
    const loadout = makeLoadout({ ...scenario, build }, library, assumptions);
    const modes = firingModes(loadout.weapon);
    const attack =
      modes.find(({ id }) => id === build.attackId) ?? must(modes[0], 'A weapon has a firing mode');
    return { ...stack, buildFor: (bodyParts) => buildAttack(loadout, attack, { bodyParts }) };
  });
  return { dots, warnings: stated.warnings };
};
