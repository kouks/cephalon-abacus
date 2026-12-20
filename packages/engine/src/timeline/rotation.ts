import type { ComboState } from './comboCount';
import { comboAfter } from './combo';
import { countAt } from './comboCount';
import type { Cycle } from './cycle';
import type { Fighting, Setup } from './fighting';
import { isInForm } from './fighting';
import { turnsOn } from './incarnon';
import type { RotationSetup } from './rotationSetup';
import { swingAfter, swingCycle } from './stance';
import type { PelletHit } from './pellet';
import type { Opportunity } from './tennokai';
import { heavyNextOf, opportunityAfter } from './tennokai';

type Next = Pick<Fighting, 'heavyNext'> & { readonly second?: boolean | undefined };

/** The heavy attack a shot is, if one: the rotation's, its second (ABA-396), or its Tennokai one. */
const heavyOf = (
  rotation: RotationSetup | undefined,
  { heavyNext, second }: Next,
): Pick<RotationSetup, 'heavy' | 'cycle'> | undefined => {
  if (heavyNext === 'tennokai') return rotation?.tennokai;
  if (heavyNext !== true) return undefined;
  return second === true ? (rotation?.second ?? rotation) : rotation;
};

/** Whether its next heavy attack is its second: its own heavy attacks take turns (ABA-396). */
const secondAfter = ({ rotation }: Setup, { heavyNext, second }: Next) =>
  rotation?.second === undefined ? {} : { second: (heavyNext === true) !== (second === true) };

/**
 * What a melee weapon fires now: its swing, a stance combo's swing it is at, or a rotation's heavy
 * attack once it has turned to it.
 */
export const swingNow = (
  { combo, swings, rotation }: Setup,
  { swing = 0, ...next }: Pick<Fighting, 'heavyNext' | 'second' | 'swing'>,
) => heavyOf(rotation, next)?.heavy ?? swings?.each[swing] ?? combo;

type Turn = { readonly cycle: Cycle; readonly heavyNext?: NonNullable<Fighting['heavyNext']> };

type From = {
  readonly from: Cycle;
  readonly at: number;
  readonly inForm?: boolean;
  readonly opportunity?: Opportunity | undefined;
  readonly second?: boolean | undefined;
};

/** The heavy attack the next one is, if one, and its charge: a heavy attack's wind-up. */
const turnTo = (
  { cycle: swung, rotation }: Setup & { readonly rotation: RotationSetup },
  { second, ...turning }: Parameters<typeof heavyNextOf>[1] & Pick<From, 'second'>,
): Pick<Cycle, 'charge'> & Pick<Required<Turn>, 'heavyNext'> => {
  const heavyNext = heavyNextOf(rotation, turning);
  const { cycle } = heavyOf(rotation, { heavyNext, second }) ?? { cycle: swung };
  return { heavyNext, charge: cycle.charge };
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
  const { from, at, inForm = false, opportunity, second } = turning;
  if (rotation === undefined || combo === undefined || rules === undefined) return { cycle: from };
  const count = countAt(combo, { at }, rules);
  const turned = { count, inForm, at, opportunity, second };
  const { heavyNext, charge } = turnTo({ ...setup, rotation }, turned);
  return { cycle: { ...from, charge }, heavyNext };
};

/** The first shot: a rotation's heavy attack if the count starts where it waits for. */
export const firstTurn = (setup: Setup, combo: ComboState | undefined): Turn =>
  turnOf(setup, combo, { from: setup.cycle, at: 0 });

/** A shot's hits on its target, and on the others it reached, which add to the combo too (ABA-570). */
type Hits = Parameters<typeof comboAfter>[2] & { readonly others?: readonly PelletHit[] };

/**
 * Whether the melee form is on as the next attack starts: on already, or turned on by this shot.
 * Asked only where a heavy attack is for the form alone.
 */
const inFormAt = (setup: Setup, state: Fighting, { hits, next }: { hits: Hits; next: number }) => {
  const form = setup.rotation?.form ?? setup.rotation?.tennokai?.wait.form;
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
  const each = { ...hits, hits: [...hits.hits, ...(hits.others ?? [])] };
  const after = comboAfter(swingNow(setup, state), state.combo, each);
  const opened = openedBy(setup, state, hits);
  const from = heavyOf(setup.rotation, state)?.cycle ?? swingCycle(setup, state);
  const at = hits.at + from.delay;
  const inForm = inFormAt(setup, state, { hits, next: at });
  const opportunity = opened.tennokai ?? state.tennokai;
  const next = secondAfter(setup, state);
  const turning = { from, at, inForm, opportunity, ...next };
  const { cycle, ...turn } = turnOf(setup, after.combo, turning);
  return { cycle, state: { ...after, ...opened, ...turn, ...next, ...swingAfter(setup, state) } };
};
