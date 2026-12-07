import type { Attack } from '@abacus/data/schema/attack';

import { buildAttack } from '@/build/buildAttack';
import { comboCount } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import { rotationHeavy } from '@/metrics/firingModes';

import type { ComboState } from './combo';
import { comboAfter, comboSetupOf, countAt } from './combo';
import type { Cycle } from './cycle';
import { cycleOf } from './cycle';
import type { Fighting, RotationSetup, Setup } from './fighting';
import { swingAfter, swingCycle } from './stance';
import type { Aimed } from './strikes';
import { strikesOf } from './strikes';

type Swinging = { readonly loadout: Loadout; readonly swing: Attack; readonly aimed: Aimed };

/** A rotation's heavy attack in a fight, if the scenario asks for one and the weapon has one. */
export const rotationSetupOf = (
  heavyAt: number | undefined,
  { loadout, swing, aimed }: Swinging,
): RotationSetup | undefined => {
  const heavy = heavyAt === undefined ? undefined : rotationHeavy(loadout.weapon, swing);
  if (heavyAt === undefined || heavy === undefined) return undefined;
  const setup = comboSetupOf(loadout, (at) => strikesOf(at, heavy, aimed));
  if (setup === undefined) return undefined;
  const cycle = cycleOf(loadout.weapon, buildAttack(loadout, heavy));
  return { at: comboCount(heavyAt), heavy: setup, cycle };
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

type From = { readonly from: Cycle; readonly at: number };

/**
 * How the cycle goes on from a shot (BIBLE §12): after its own delay, a rotation turns to its heavy
 * attack if the count has got to the one it waits for by the time the next attack starts, and to
 * its swing otherwise. The next attack's charge, a heavy attack's wind-up, comes before it.
 */
const turnOf = (setup: Setup, combo: ComboState | undefined, { from, at }: From): Turn => {
  const { rotation, cycle } = setup;
  const rules = setup.combo?.rules;
  if (rotation === undefined || combo === undefined || rules === undefined) return { cycle: from };
  const heavyNext = countAt(combo, { at }, rules) >= rotation.at;
  return { cycle: { ...from, charge: (heavyNext ? rotation.cycle : cycle).charge }, heavyNext };
};

/** The first shot: a rotation's heavy attack if the count starts where it waits for. */
export const firstTurn = (setup: Setup, combo: ComboState | undefined): Turn =>
  turnOf(setup, combo, { from: setup.cycle, at: 0 });

/** The counter after a shot, and the cycle it goes on by, with the attack it turns to. */
export const meleeAfter = (
  setup: Setup,
  state: Fighting,
  hits: Parameters<typeof comboAfter>[2],
) => {
  const after = comboAfter(swingNow(setup, state), state.combo, hits);
  const heavy = state.heavyNext === true ? setup.rotation?.cycle : undefined;
  const from = heavy ?? swingCycle(setup, state);
  const { cycle, ...turn } = turnOf(setup, after.combo, { from, at: hits.at + from.delay });
  return { cycle, state: { ...after, ...turn, ...swingAfter(setup, state) } };
};
