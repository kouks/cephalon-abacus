import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { buildAttack } from '@/build/buildAttack';
import { comboCount } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import { meleeFormAt } from '@/build/stats/formAmmo';
import { rotationHeavies } from '@/metrics/firingModes';

import type { ComboSetup } from './combo';
import { comboSetupOf } from './combo';
import type { Cycle } from './cycle';
import { cycleOf } from './cycle';
import type { Aimed } from './strikes';
import { strikesOf } from './strikes';
import type { TennokaiSetup, Wait } from './tennokai';
import { tennokaiSetupOf } from './tennokai';

/** One of a rotation's heavy attacks: what it strikes at each count, and its cycle (BIBLE §12). */
export type RotationHeavy = { readonly heavy: ComboSetup; readonly cycle: Cycle };

/** A rotation's heavy attack: the count it waits for, what it strikes, and its cycle (BIBLE §12). */
export type RotationSetup = RotationHeavy &
  Wait & {
    /** Its class's second heavy attack, which takes turns with it (ABA-396). Absent: none. */
    readonly second?: RotationHeavy;
    /** Its heavy attack on a Tennokai opportunity, which keeps the counter. Absent: not enabled. */
    readonly tennokai?: TennokaiSetup;
  };

type HeavyAt = NonNullable<Scenario['build']['heavyAt']>;
type OnOpportunity = Scenario['build']['heavyOnOpportunity'];

type Swinging = {
  readonly loadout: Loadout;
  readonly swing: Attack;
  readonly aimed: Aimed;
  /** A heavy attack on every Tennokai opportunity, or only for the form: `heavyOnOpportunity`. */
  readonly onOpportunity: OnOpportunity;
};

/** No count is enough: the heavy attack is never swung. */
const NEVER: Wait = { at: Number.POSITIVE_INFINITY };
/** Any count is: on every opportunity. */
const ALWAYS: Wait = { at: 0 };

/**
 * What a heavy attack waits for: a count the weapon gets to, and for `'form'` the melee form's
 * multiplier (§14), which a weapon without one never gets to.
 */
const waitOf = (heavyAt: HeavyAt | undefined, { weapon, combo }: Loadout): Wait => {
  const multiplier = heavyAt === 'form' ? meleeFormAt(weapon) : heavyAt;
  if (multiplier === undefined) return NEVER;
  return {
    at: comboCount(multiplier, combo?.most),
    ...(heavyAt === 'form' ? { form: multiplier } : {}),
  };
};

/** Its own heavy attack: what it strikes at each count, and its cycle. */
const ownHeavyOf = (heavy: Attack, { loadout, aimed }: Swinging): RotationHeavy | undefined => {
  const setup = comboSetupOf(loadout, (at) => strikesOf(at, heavy, aimed));
  return setup && { heavy: setup, cycle: cycleOf(loadout.weapon, buildAttack(loadout, heavy)) };
};

/** Its own heavy attacks: the first, and its class's second, which takes turns with it (ABA-396). */
const ownHeaviesOf = (swinging: Swinging, [heavy, second]: readonly Attack[]) => {
  const first = heavy && ownHeavyOf(heavy, swinging);
  const other = second && ownHeavyOf(second, swinging);
  return first && { ...first, ...(other && { second: other }) };
};

/**
 * A rotation's heavy attack in a fight, if the scenario asks for one and the weapon has one: at the
 * melee form's multiplier for `'form'`, and none without a melee form (BIBLE §14); and on Tennokai
 * opportunities, where the build enables it, always the first heavy attack (§12).
 */
export const rotationSetupOf = (
  heavyAt: HeavyAt | undefined,
  swinging: Swinging,
): RotationSetup | undefined => {
  const { loadout, swing, aimed, onOpportunity } = swinging;
  const heavies = rotationHeavies(loadout.weapon, swing);
  const [heavy] = heavies;
  if (heavy === undefined) return undefined;
  const wait = waitOf(heavyAt, loadout);
  const taken = onOpportunity === true ? ALWAYS : waitOf(onOpportunity, loadout);
  const tennokai = tennokaiSetupOf(heavy, { loadout, aimed, wait: taken });
  if (wait === NEVER && (tennokai === undefined || taken === NEVER)) return undefined;
  const own = ownHeaviesOf(swinging, heavies);
  return own && { ...wait, ...own, ...(tennokai && { tennokai }) };
};
