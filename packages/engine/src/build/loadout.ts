import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { StanceHit } from '@abacus/data/schema/stance';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Assumptions } from '@/assumptions';
import { settledOf } from '@/assumptions';

import { asAimed } from './aimed';
import { collectEffects } from './collectEffects';
import type { Combo } from './combo';
import { findWeapon } from './incarnon';
import { comboOf } from './combo';
import type { SniperCombo } from './sniperCombo';
import { sniperComboOf } from './sniperCombo';
import type { Collected } from './types';

/** A scenario's weapon with everything on it, read from the library once. */
export type Loadout = {
  readonly build: Scenario['build'];
  readonly library: Library;
  readonly weapon: Weapon;
  readonly collected: Collected;
  /** A melee weapon's combo counter (BIBLE §12). Absent: any other weapon. */
  readonly combo?: Combo;
  /** A sniper rifle's shot combo, while aiming (BIBLE §4). Absent: any other weapon, or from the hip. */
  readonly sniper?: SniperCombo;
  /** The stance hit its attacks are built as (BIBLE §12). Absent: the attacks as they are. */
  readonly stance?: StanceHit;
  readonly assumptions: Assumptions;
};

export const makeLoadout = (
  scenario: Scenario,
  library: Library,
  assumptions: Partial<Assumptions> = {},
): Loadout => {
  const { build } = scenario;
  const weapon = asAimed(findWeapon(library, build.weaponId), build);
  const all = settledOf(assumptions);
  const collected = collectEffects(scenario, library, all);
  const combo = comboOf(build, { weapon, collected, library });
  const sniper = sniperComboOf(build, { weapon, collected, library });
  return {
    build,
    library,
    weapon,
    collected,
    ...(combo === undefined ? {} : { combo }),
    ...(sniper === undefined ? {} : { sniper }),
    assumptions: all,
  };
};
