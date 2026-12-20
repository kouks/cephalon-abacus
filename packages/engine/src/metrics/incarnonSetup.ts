import { must } from '@abacus/data/assert';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Stacks } from '@/build/contributions';
import type { Loadout } from '@/build/loadout';
import { isHeavy } from '@/build/combo';
import { isForm, meleeFormAt } from '@/build/stats/formAmmo';
import type { IncarnonSetup } from '@/timeline/fighting';

import type { Arming } from './arming';
import { armedAtStacks } from './arming';

const isFormSwitch = ({ trigger }: { readonly trigger: string }) =>
  trigger === 'incarnonFormActive';

/** The stacks with every `incarnonFormActive` switch on: the form's bonuses (BIBLE §14). */
const inForm = ({ collected }: Loadout, stacks: Stacks): Stacks =>
  new Map([
    ...stacks,
    ...collected.conditionals
      .filter(isFormSwitch)
      .map(({ key, maxStacks }) => [key, maxStacks] as const),
  ]);

/** Whether the fight lands a heavy attack: a heavy rule's, Tennokai's, or the firing mode's own. */
const landsHeavy = ({ heavyAt, heavyOnOpportunity, attack }: Arming, { combo }: Loadout) =>
  heavyAt !== undefined ||
  (heavyOnOpportunity !== undefined && combo?.tennokai !== undefined) ||
  isHeavy(attack);

/**
 * Whether the fight turns the weapon's form on (BIBLE §14): a melee form wherever a heavy attack
 * lands, with no switch; a gun's where the scenario says so and it isn't firing the form already.
 */
const isFought = ({ incarnonForm }: Scenario['build'], loadout: Loadout, arming: Arming) => {
  const { weapon } = loadout;
  if (weapon.incarnon === undefined) return false;
  if (meleeFormAt(weapon) !== undefined) return landsHeavy(arming, loadout);
  return incarnonForm === true && !isForm(arming.attack);
};

/** A fight that turns the form on starts out of it, its bonuses off whatever the scenario says. */
export const outOfForm = (build: Scenario['build'], loadout: Loadout, arming: Arming): Loadout => {
  if (!isFought(build, loadout, arming)) return loadout;
  const { collected } = loadout;
  const conditionals = collected.conditionals.map((each) =>
    isFormSwitch(each) ? { ...each, stacks: 0 } : each,
  );
  return { ...loadout, collected: { ...collected, conditionals } };
};

/** What the form fires: a gun's form's first attack, or a melee weapon's own, with its bonuses. */
const formArming = ({ weapon }: Loadout, arming: Arming): Arming => {
  const incarnon = must(weapon.incarnon, 'An Incarnon weapon');
  if (incarnon.charge.source === 'heavyAtCombo') return arming;
  const first = must(incarnon.attacks[0], 'The schema requires an attack').id;
  const attack = must(
    weapon.attacks.find(({ id }) => id === first),
    'The form’s attacks join the weapon’s',
  );
  return { attack, aimed: arming.aimed };
};

/**
 * An Incarnon weapon's form in a fight, if the scenario fires it and the firing mode isn't a gun's
 * form already (BIBLE §14): its firing mode at each stack count, with its bonuses on.
 */
export const incarnonSetupOf = (
  build: Scenario['build'],
  { loadout, arming }: { readonly loadout: Loadout; readonly arming: Arming },
): IncarnonSetup | undefined => {
  const { incarnon } = loadout.weapon;
  if (!isFought(build, loadout, arming) || incarnon === undefined) return undefined;
  const armedAt = armedAtStacks(loadout, formArming(loadout, arming));
  return { charge: incarnon.charge, armedAt: (stacks) => armedAt(inForm(loadout, stacks)) };
};
