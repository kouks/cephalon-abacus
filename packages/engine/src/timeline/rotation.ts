import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { buildAttack } from '@/build/buildAttack';
import { comboCount } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import { meleeFormAt } from '@/build/stats/formAmmo';
import { rotationHeavy } from '@/metrics/firingModes';

import type { ComboState } from './combo';
import { comboAfter, comboSetupOf, countAt } from './combo';
import type { Cycle } from './cycle';
import { cycleOf } from './cycle';
import type { Fighting, RotationSetup, Setup } from './fighting';
import { isInForm } from './fighting';
import { turnsOn } from './incarnon';
import { swingAfter, swingCycle } from './stance';
import type { Opportunity } from './tennokai';
import { heavyNextOf, opportunityAfter, tennokaiSetupOf } from './tennokai';
import type { Aimed } from './strikes';
import { strikesOf } from './strikes';

type HeavyAt = NonNullable<Scenario['build']['heavyAt']>;

type Swinging = {
  readonly loadout: Loadout;
  readonly swing: Attack;
  readonly aimed: Aimed;
  /** A heavy attack on every Tennokai opportunity: `heavyOnOpportunity`. */
  readonly onOpportunity: boolean;
};

/** What its own heavy attack waits for: a count, and for `'form'` the form's multiplier (§14). */
const waitOf = (heavyAt: HeavyAt | undefined, weapon: Weapon) => {
  const multiplier = heavyAt === 'form' ? meleeFormAt(weapon) : heavyAt;
  if (multiplier === undefined) return undefined;
  return { at: comboCount(multiplier), ...(heavyAt === 'form' ? { form: multiplier } : {}) };
};

/** A rotation that swings a heavy attack only on Tennokai opportunities: no count is enough. */
const NO_WAIT = { at: Number.POSITIVE_INFINITY };

/** Its own heavy attack: what it strikes at each count, and its cycle. */
const ownHeavyOf = (heavy: Attack, { loadout, aimed }: Swinging) => {
  const setup = comboSetupOf(loadout, (at) => strikesOf(at, heavy, aimed));
  return setup && { heavy: setup, cycle: cycleOf(loadout.weapon, buildAttack(loadout, heavy)) };
};

/**
 * A rotation's heavy attack in a fight, if the scenario asks for one and the weapon has one: at the
 * melee form's multiplier for `'form'`, and none without a melee form (BIBLE §14); and on Tennokai
 * opportunities, where the build enables it (§12).
 */
export const rotationSetupOf = (
  heavyAt: HeavyAt | undefined,
  swinging: Swinging,
): RotationSetup | undefined => {
  const { loadout, swing, aimed, onOpportunity } = swinging;
  const heavy = rotationHeavy(loadout.weapon, swing);
  if (heavy === undefined) return undefined;
  const wait = waitOf(heavyAt, loadout.weapon);
  const tennokai = tennokaiSetupOf(heavy, { loadout, aimed, onOpportunity });
  if (wait === undefined && tennokai?.onOpportunity !== true) return undefined;
  const own = ownHeavyOf(heavy, swinging);
  return own && { ...(wait ?? NO_WAIT), ...own, ...(tennokai && { tennokai }) };
};

/** The heavy attack a shot is, if one: the rotation's, or its Tennokai one. */
const heavyOf = (
  rotation: RotationSetup | undefined,
  heavyNext: Fighting['heavyNext'],
): Pick<RotationSetup, 'heavy' | 'cycle'> | undefined =>
  heavyNext === 'tennokai' ? rotation?.tennokai : heavyNext === true ? rotation : undefined;

/**
 * What a melee weapon fires now: its swing, a stance combo's swing it is at, or a rotation's heavy
 * attack once it has turned to it.
 */
export const swingNow = (
  { combo, swings, rotation }: Setup,
  { heavyNext, swing = 0 }: Pick<Fighting, 'heavyNext' | 'swing'>,
) => heavyOf(rotation, heavyNext)?.heavy ?? swings?.each[swing] ?? combo;

type Turn = { readonly cycle: Cycle; readonly heavyNext?: NonNullable<Fighting['heavyNext']> };

type From = {
  readonly from: Cycle;
  readonly at: number;
  readonly inForm?: boolean;
  readonly opportunity?: Opportunity | undefined;
};

/** The heavy attack the next one is, if one, and its charge: a heavy attack's wind-up. */
const turnTo = (
  setup: Setup,
  turning: Parameters<typeof heavyNextOf>[1],
): Pick<Cycle, 'charge'> & Pick<Required<Turn>, 'heavyNext'> => {
  const heavyNext = heavyNextOf(setup.rotation?.tennokai, turning);
  return { heavyNext, charge: (heavyOf(setup.rotation, heavyNext)?.cycle ?? setup.cycle).charge };
};

/**
 * How the cycle goes on from a shot (BIBLE §12): after its own delay, a rotation turns to its heavy
 * attack if the count has got to the one it waits for by the time the next attack starts, and to
 * its swing otherwise; one only for the form, not while the form is on. The next attack's charge,
 * a heavy attack's wind-up, comes before it.
 */
const turnOf = (setup: Setup, combo: ComboState | undefined, turning: From): Turn => {
  const { rotation } = setup;
  const rules = setup.combo?.rules;
  const { from, at, inForm, opportunity } = turning;
  if (rotation === undefined || combo === undefined || rules === undefined) return { cycle: from };
  const waits = rotation.form !== undefined && inForm === true;
  const counted = !waits && countAt(combo, { at }, rules) >= rotation.at;
  const { heavyNext, charge } = turnTo(setup, { counted, at, opportunity });
  return { cycle: { ...from, charge }, heavyNext };
};

/** The first shot: a rotation's heavy attack if the count starts where it waits for. */
export const firstTurn = (setup: Setup, combo: ComboState | undefined): Turn =>
  turnOf(setup, combo, { from: setup.cycle, at: 0 });

type Hits = Parameters<typeof comboAfter>[2];

/** Whether the melee form is on as the next attack starts: on already, or turned on by this shot. */
const inFormAt = (setup: Setup, state: Fighting, { hits, next }: { hits: Hits; next: number }) => {
  const form = setup.rotation?.form;
  return form !== undefined && (isInForm(state, next) || hits.hits.some(turnsOn(form)));
};

/** Tennokai's opportunity after a shot: a Tennokai heavy attack takes it, and a swing may open one. */
const openedBy = (setup: Setup, state: Fighting, hits: Hits) =>
  opportunityAfter(setup.rotation?.tennokai, state.tennokai, {
    ...hits,
    fired: swingNow(setup, state)?.fired,
    takes: state.heavyNext === 'tennokai',
  });

/** The counter after a shot, and the cycle it goes on by, with the attack it turns to. */
export const meleeAfter = (setup: Setup, state: Fighting, hits: Hits) => {
  const after = comboAfter(swingNow(setup, state), state.combo, hits);
  const opened = openedBy(setup, state, hits);
  const from = heavyOf(setup.rotation, state.heavyNext)?.cycle ?? swingCycle(setup, state);
  const at = hits.at + from.delay;
  const inForm = inFormAt(setup, state, { hits, next: at });
  const opportunity = opened.tennokai ?? state.tennokai;
  const { cycle, ...turn } = turnOf(setup, after.combo, { from, at, inForm, opportunity });
  return { cycle, state: { ...after, ...opened, ...turn, ...swingAfter(setup, state) } };
};
