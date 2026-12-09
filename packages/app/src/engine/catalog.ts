import type { Library } from '@abacus/data/load/library';

import { fits } from '@/mods/fits';

import type { Catalog, Named } from './protocol';

/** The target that the library doesn't have. */
const NEUTRAL_DUMMY: Named = { id: 'neutral-dummy', name: 'Neutral dummy' };

const named = ({ id, name }: Named): Named => ({ id, name });

/** Every weapon of the library, with the modules that fit it, and every target. */
export const catalogOf = ({ weapons, modules, enemies }: Library): Catalog => ({
  weapons: [...weapons.values()].map((weapon) => ({
    ...named(weapon),
    modules: [...modules.values()].filter((module) => fits(module, weapon)).map(named),
  })),
  targets: [NEUTRAL_DUMMY, ...[...enemies.values()].map(named)],
});
