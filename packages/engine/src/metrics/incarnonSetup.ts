import { must } from '@abacus/data/assert';
import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Loadout } from '@/build/loadout';
import type { IncarnonSetup } from '@/timeline/fighting';
import type { Aimed } from '@/timeline/strikes';

import { armedAtStacks } from './arming';

type Firing = { readonly loadout: Loadout; readonly attack: Attack; readonly aimed: Aimed };

/**
 * An Incarnon gun's form in a fight, if the scenario fires it and the firing mode isn't the form
 * already (BIBLE §14). A melee weapon's form, which a heavy attack turns on, is ABA-147's.
 */
export const incarnonSetupOf = (
  { incarnonForm }: Scenario['build'],
  { loadout, attack, aimed }: Firing,
): IncarnonSetup | undefined => {
  const { incarnon, attacks } = loadout.weapon;
  if (incarnonForm !== true || incarnon === undefined) return undefined;
  const { source, perHit, max } = incarnon.charge;
  if (source === 'heavyAtCombo' || attack.flags?.includes('incarnon') === true) return undefined;
  const first = must(incarnon.attacks[0], 'The schema requires an attack').id;
  const form = must(
    attacks.find(({ id }) => id === first),
    'The form’s attacks join the weapon’s',
  );
  return {
    charge: { source, perHit, max },
    armedAt: armedAtStacks(loadout, { attack: form, aimed }),
  };
};
