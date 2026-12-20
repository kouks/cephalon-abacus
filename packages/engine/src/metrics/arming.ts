import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { buildAttack } from '@/build/buildAttack';
import type { Stacks } from '@/build/contributions';
import { explosionsBy } from '@/build/deathExplosions';
import type { Loadout } from '@/build/loadout';
import { comboSetupOf } from '@/timeline/combo';
import { cycleOf } from '@/timeline/cycle';
import type { Armed } from '@/timeline/fighting';
import { hookedOf } from '@/timeline/hooked';
import { rotationSetupOf } from '@/timeline/rotationSetup';
import { sniperSetupOf } from '@/timeline/sniper';
import { stanceSwingsOf } from '@/timeline/stance';
import type { Aimed } from '@/timeline/strikes';
import { strikesOf } from '@/timeline/strikes';

import { reloadThrowsOf } from './firingModes';

import type { TimedCombo } from './comboOf';

export type Arming = {
  readonly attack: Attack;
  readonly aimed: Aimed;
  readonly heavyAt?: Scenario['build']['heavyAt'];
  readonly heavyOnOpportunity?: Scenario['build']['heavyOnOpportunity'];
  readonly stance?: TimedCombo;
};

/** The volley the firing mode's kills charge, and what each of its shots strikes (ABA-645). */
const volleyOf = (loadout: Loadout, aimed: Aimed) => {
  const fired = loadout.weapon.attacks.find(({ volley }) => volley !== undefined);
  if (fired?.volley === undefined) return {};
  const source = { id: fired.id, name: fired.name };
  return { volley: { ...fired.volley, strikes: strikesOf(loadout, fired, aimed), source } };
};

/** How the firing mode fires and what each shot strikes, with the loadout as it is. */
export const armedOf = (loadout: Loadout, arming: Arming): Armed => {
  const { attack, aimed, heavyAt, stance } = arming;
  const combo = comboSetupOf(loadout, (at) => strikesOf(at, attack, aimed));
  const sniper = sniperSetupOf(loadout, (at) => strikesOf(at, attack, aimed));
  const hooked = hookedOf(loadout, (shot) => strikesOf(loadout, attack, { ...aimed, shot }));
  const onOpportunity = arming.heavyOnOpportunity;
  const rotation = rotationSetupOf(heavyAt, { loadout, swing: attack, aimed, onOpportunity });
  const cycle = cycleOf(loadout.weapon, buildAttack(loadout, attack));
  const swinging = stance && stanceSwingsOf(loadout, cycle, { attack, aimed, combo: stance });
  const [thrown] = reloadThrowsOf(loadout.weapon);
  return {
    cycle,
    strikes: strikesOf(loadout, attack, aimed),
    ...(thrown === undefined ? {} : { thrown: strikesOf(loadout, thrown, aimed) }),
    ...explosionsBy(loadout),
    ...volleyOf(loadout, aimed),
    ...(combo === undefined ? {} : { combo }),
    ...(sniper === undefined ? {} : { sniper }),
    ...(hooked === undefined ? {} : { hooked }),
    ...(rotation === undefined ? {} : { rotation }),
    ...(loadout.weapon.melee === undefined ? {} : { melee: loadout.weapon.melee }),
    ...swinging,
  };
};

/** The loadout with its switches at these stacks, which the firing mode is built with (BIBLE §13). */
const atStacks = (loadout: Loadout, stacks: Stacks): Loadout => {
  const { collected } = loadout;
  const conditionals = collected.conditionals.map((each) => ({
    ...each,
    stacks: stacks.get(each.key) ?? each.stacks,
  }));
  return { ...loadout, collected: { ...collected, conditionals } };
};

/** Firing modes kept built at most: in expected value, stacks are shares that seldom come again. */
const MOST_KEPT = 64;

/** The firing mode built at each stack count of the build's switches, the latest kept (BIBLE §13). */
export const armedAtStacks = (loadout: Loadout, arming: Arming) => {
  const kept = new Map<string, Armed>();
  return (stacks: Stacks): Armed => {
    const key = [...stacks.values()].join();
    const built = kept.get(key) ?? armedOf(atStacks(loadout, stacks), arming);
    if (kept.size >= MOST_KEPT) kept.clear();
    kept.set(key, built);
    return built;
  };
};
