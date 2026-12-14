import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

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
import type { Aimed } from './strikes';
import { strikesOf } from './strikes';

type HeavyAt = NonNullable<Scenario['build']['heavyAt']>;

type Swinging = { readonly loadout: Loadout; readonly swing: Attack; readonly aimed: Aimed };

/**
 * A rotation's heavy attack in a fight, if the scenario asks for one and the weapon has one: at the
 * melee form's multiplier for `'form'`, and none without a melee form (BIBLE §14).
 */
export const rotationSetupOf = (
  heavyAt: HeavyAt | undefined,
  { loadout, swing, aimed }: Swinging,
): RotationSetup | undefined => {
  const multiplier = heavyAt === 'form' ? meleeFormAt(loadout.weapon) : heavyAt;
  const heavy = multiplier === undefined ? undefined : rotationHeavy(loadout.weapon, swing);
  if (multiplier === undefined || heavy === undefined) return undefined;
  const setup = comboSetupOf(loadout, (at) => strikesOf(at, heavy, aimed));
  if (setup === undefined) return undefined;
  const cycle = cycleOf(loadout.weapon, buildAttack(loadout, heavy));
  const form = heavyAt === 'form' ? { form: multiplier } : {};
  return { at: comboCount(multiplier), heavy: setup, cycle, ...form };
};

/**
 * What a melee weapon fires now: its swing, a stance combo's swing it is at, or a rotation's heavy
 * attack once it has turned to it.
 */
export const swingNow = (
  { combo, swings, rotation }: Setup,
  { heavyNext, swing = 0 }: Pick<Fighting, 'heavyNext' | 'swing'>,
) => (heavyNext === true ? rotation?.heavy : (swings?.each[swing] ?? combo));

type Turn = { readonly cycle: Cycle; readonly heavyNext?: boolean };

type From = { readonly from: Cycle; readonly at: number; readonly inForm?: boolean };

/**
 * How the cycle goes on from a shot (BIBLE §12): after its own delay, a rotation turns to its heavy
 * attack if the count has got to the one it waits for by the time the next attack starts, and to
 * its swing otherwise; one only for the form, not while the form is on. The next attack's charge,
 * a heavy attack's wind-up, comes before it.
 */
const turnOf = (setup: Setup, combo: ComboState | undefined, { from, at, inForm }: From): Turn => {
  const { rotation, cycle } = setup;
  const rules = setup.combo?.rules;
  if (rotation === undefined || combo === undefined || rules === undefined) return { cycle: from };
  const waits = rotation.form !== undefined && inForm === true;
  const heavyNext = !waits && countAt(combo, { at }, rules) >= rotation.at;
  return { cycle: { ...from, charge: (heavyNext ? rotation.cycle : cycle).charge }, heavyNext };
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

/** The counter after a shot, and the cycle it goes on by, with the attack it turns to. */
export const meleeAfter = (setup: Setup, state: Fighting, hits: Hits) => {
  const after = comboAfter(swingNow(setup, state), state.combo, hits);
  const heavy = state.heavyNext === true ? setup.rotation?.cycle : undefined;
  const from = heavy ?? swingCycle(setup, state);
  const at = hits.at + from.delay;
  const inForm = inFormAt(setup, state, { hits, next: at });
  const { cycle, ...turn } = turnOf(setup, after.combo, { from, at, inForm });
  return { cycle, state: { ...after, ...turn, ...swingAfter(setup, state) } };
};
