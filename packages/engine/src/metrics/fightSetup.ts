import { must } from '@abacus/data/assert';
import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { buildAttack } from '@/build/buildAttack';
import type { Stacks } from '@/build/contributions';
import type { Loadout } from '@/build/loadout';
import type { Defence } from '@/resolve/defence';
import { fullOf } from '@/resolve/defence';
import type { Roller } from '@/resolve/roller';
import { comboSetupOf } from '@/timeline/combo';
import { cycleOf } from '@/timeline/cycle';
import { hookedOf } from '@/timeline/hooked';
import { stateOf } from '@/timeline/enemyState';
import type { Armed, Setup, Switching } from '@/timeline/fighting';
import { GATE_WINDOW } from '@/timeline/gate';
import { rotationSetupOf } from '@/timeline/rotation';
import { sniperSetupOf } from '@/timeline/sniper';
import type { Aimed } from '@/timeline/strikes';
import { stanceSwingsOf } from '@/timeline/stance';
import { strikesOf } from '@/timeline/strikes';
import { isEarning } from '@/timeline/switches';

import { enemyOf } from './enemyOf';
import { enemyCaps, startingOf } from './enemyStatuses';
import type { TimedCombo } from './comboOf';
import { timedCombo } from './comboOf';

/** The shield gate's window, open from the start if the scenario says shields just broke (T-49). */
const windowOf = ({ gated }: Defence) =>
  gated === true ? { gate: { until: GATE_WINDOW, share: 1 } } : {};

type Arming = {
  readonly attack: Attack;
  readonly aimed: Aimed;
  readonly heavyAt?: number;
  readonly stance?: TimedCombo;
};

/** How the firing mode fires and what each shot strikes, with the loadout as it is. */
const armedOf = (loadout: Loadout, { attack, aimed, heavyAt, stance }: Arming): Armed => {
  const combo = comboSetupOf(loadout, (at) => strikesOf(at, attack, aimed));
  const sniper = sniperSetupOf(loadout, (at) => strikesOf(at, attack, aimed));
  const hooked = hookedOf(loadout, (shot) => strikesOf(loadout, attack, { ...aimed, shot }));
  const rotation = rotationSetupOf(heavyAt, { loadout, swing: attack, aimed });
  const cycle = cycleOf(loadout.weapon, buildAttack(loadout, attack));
  const swinging = stance && stanceSwingsOf(loadout, cycle, { attack, aimed, combo: stance });
  return {
    cycle,
    strikes: strikesOf(loadout, attack, aimed),
    ...(combo === undefined ? {} : { combo }),
    ...(sniper === undefined ? {} : { sniper }),
    ...(hooked === undefined ? {} : { hooked }),
    ...(rotation === undefined ? {} : { rotation }),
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

/** How much of the shots hits a weak point: what a kill elsewhere is on as well. */
const weakPointOf = ({ strikes: [shot] }: Armed) =>
  (shot?.parts ?? [])
    .filter(({ part }) => part.bodyParts.includes('weakPoint'))
    .reduce((sum, { share }) => sum + share, 0);

/** The firing mode built at each stack count of the build's switches, if some earn stacks. */
type Armable = { readonly loadout: Loadout; readonly arming: Arming; readonly armed: Armed };

const switchingOf = (scenario: Scenario, { loadout, arming, armed }: Armable) => {
  const { conditionals } = loadout.collected;
  if (!conditionals.some(isEarning)) return undefined;
  const kept = new Map<string, Armed>();
  const armedAt = (stacks: Stacks) => {
    const key = [...stacks.values()].join();
    const built = kept.get(key) ?? armedOf(atStacks(loadout, stacks), arming);
    if (kept.size >= MOST_KEPT) kept.clear();
    kept.set(key, built);
    return built;
  };
  const { killRate = 0 } = scenario;
  const switching: Switching = { conditionals, armedAt, weakPoint: weakPointOf(armed) };
  return killRate > 0 ? { ...switching, killEvery: 1 / killRate } : switching;
};

type Setting = { readonly loadout: Loadout; readonly attackId: string; readonly roller: Roller };

/** The scenario's firing mode against its enemy, as a fight starts (BIBLE §9). */
export const setupOf = (scenario: Scenario, { loadout, attackId, roller }: Setting): Setup => {
  const { library, weapon } = loadout;
  const attack = must(
    weapon.attacks.find(({ id }) => id === attackId),
    'The metrics name one of its attacks',
  );
  const { target, defence, stats } = enemyOf(scenario.enemy, library);
  const fight = {
    target,
    defence: { ...defence, gated: false },
    most: fullOf(stats),
    library,
    enemy: enemyCaps(scenario, library),
    roller,
  };
  const fresh = {
    ...stateOf(defence.left),
    ...windowOf(defence),
    ...(defence.parts === undefined ? {} : { parts: defence.parts }),
  };
  const aimed = { target, aim: scenario.aim, distance: scenario.distance };
  const { heavyAt } = scenario.build;
  const stance = timedCombo(scenario.build.stance, loadout);
  const arming = {
    ...{ attack, aimed },
    ...(heavyAt === undefined ? {} : { heavyAt }),
    ...(stance === undefined ? {} : { stance }),
  };
  const armed = armedOf(loadout, arming);
  const switching = switchingOf(scenario, { loadout, arming, armed });
  return {
    ...armed,
    ...(switching === undefined ? {} : { switching }),
    fight,
    enemy: { ...fresh, ...startingOf(scenario, library, fresh) },
  };
};
