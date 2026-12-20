import type { Attack } from '@abacus/data/schema/attack';

import { buildAttack } from '@/build/buildAttack';
import type { Tennokai } from '@/build/tennokai';
import { isHeavy } from '@/build/combo';
import type { Loadout } from '@/build/loadout';
import { tennokaiHeavyOf } from '@/metrics/firingModes';
import type { Roller } from '@/resolve/roller';

import type { ComboSetup } from './combo';
import { comboSetupOf, isLanded } from './combo';
import type { Cycle } from './cycle';
import { cycleOf } from './cycle';
import type { PelletHit } from './pellet';
import type { Aimed } from './strikes';
import { strikesOf } from './strikes';

/** Tennokai in a fight (BIBLE §12): the way to the next opportunity, a share, and until when one is up. */
export type Opportunity = { readonly progress: number; readonly until: number };

/** A rotation's heavy attack as a Tennokai one, which keeps the counter, and Tennokai's rules. */
export type TennokaiSetup = {
  readonly rules: Tennokai;
  readonly heavy: ComboSetup;
  readonly cycle: Cycle;
  /** A heavy attack on every opportunity, not only where the rotation swings one anyway. */
  readonly onOpportunity: boolean;
  /** Whether one can't open while one is up (T-132), asked only once a swing lands in one. */
  readonly oneAtATime: () => boolean;
};

type Arming = { readonly loadout: Loadout; readonly aimed: Aimed; readonly onOpportunity: boolean };

/** The heavy attack as a Tennokai one, with the `tennokai` tag; none where Tennokai isn't enabled. */
export const tennokaiSetupOf = (
  heavy: Attack,
  { loadout, aimed, onOpportunity }: Arming,
): TennokaiSetup | undefined => {
  const rules = loadout.combo?.tennokai;
  if (rules === undefined) return undefined;
  const tennokai = tennokaiHeavyOf(loadout, heavy);
  const { attack } = tennokai;
  const setup = comboSetupOf(tennokai.loadout, (at) => strikesOf(at, attack, aimed));
  if (setup === undefined) return undefined;
  const cycle = cycleOf(loadout.weapon, buildAttack(tennokai.loadout, attack));
  const oneAtATime = () => loadout.assumptions.tennokaiOneAtATime;
  return { rules, heavy: setup, cycle, onOpportunity, oneAtATime };
};

/** Whether an opportunity is up at a time. */
export const isUp = (opportunity: Opportunity | undefined, at: number): boolean =>
  at < (opportunity?.until ?? 0);

type Turning = {
  readonly counted: boolean;
  readonly at: number;
  readonly opportunity?: Opportunity | undefined;
};

/**
 * The heavy attack next (BIBLE §12): a Tennokai one if an opportunity is up as it starts and the
 * rotation swings a heavy attack then, or one on every opportunity; its own if its count is there.
 */
export const heavyNextOf = (
  setup: TennokaiSetup | undefined,
  turning: Turning,
): boolean | 'tennokai' =>
  setup !== undefined &&
  isUp(turning.opportunity, turning.at) &&
  (turning.counted || setup.onOpportunity)
    ? 'tennokai'
    : turning.counted;

/** A way this close to whole is whole: expected value adds chances that may never sum exactly. */
const WHOLE = 1 - 1e-9;

type Swung = {
  readonly at: number;
  readonly hits: readonly PelletHit[];
  readonly roller: Roller;
  /** The attack the shot fired. */
  readonly fired: Attack | undefined;
};

/** A swing that lands, once however many hits it lands; a heavy attack counts as none (the wiki). */
const lands = ({ hits, fired }: Swung) =>
  fired !== undefined && !isHeavy(fired) && hits.some((hit) => isLanded(hit, fired));

/** A swing that lands opens one with the chance, or each `every` swings, for its window. */
const opened = ({ chance, every, window }: Tennokai, now: Opportunity, { at, roller }: Swung) => {
  const progress = now.progress + (every === undefined ? roller.count(chance) : 1 / every);
  return progress < WHOLE
    ? { ...now, progress }
    : { progress: Math.max(progress - 1, 0), until: at + window };
};

/**
 * The opportunity after a shot (BIBLE §12): a Tennokai heavy attack takes the one up, and a swing
 * that lands may open one, not while one is up if `tennokaiOneAtATime` (T-132).
 */
export const opportunityAfter = (
  setup: TennokaiSetup | undefined,
  now: Opportunity = { progress: 0, until: 0 },
  swung: Swung & { readonly takes: boolean },
): { readonly tennokai?: Opportunity } => {
  if (setup === undefined) return {};
  if (swung.takes) return { tennokai: { ...now, until: Math.min(now.until, swung.at) } };
  if (!lands(swung) || (isUp(now, swung.at) && setup.oneAtATime())) return {};
  return { tennokai: opened(setup.rules, now, swung) };
};
