import { must } from '@abacus/data/assert';
import { roleOf } from '@abacus/data/schema/enemy';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Loadout } from '@/build/loadout';
import { reloadCaster } from '@/build/reloadByCast';
import type { Conditional } from '@/build/types';
import type { Defence } from '@/resolve/defence';
import { fullOf } from '@/resolve/defence';
import type { Roller } from '@/resolve/roller';
import type { AimedPart } from '@/resolve/target';
import { stateOf } from '@/timeline/enemyState';
import type { Foe } from '@/timeline/foe';
import type { Armed, Setup, Switching } from '@/timeline/fighting';
import { GATE_WINDOW } from '@/timeline/gate';
import { isPerShot } from '@/timeline/firstShot';
import { type InFight, isEarning } from '@/timeline/switches';

import type { Arming } from './arming';
import { armedAtStacks, armedOf } from './arming';
import { enemyOf } from './enemyOf';
import { incarnonSetupOf, outOfForm } from './incarnonSetup';
import { enemyCaps } from './enemyCaps';
import { startingOf } from './enemyStatuses';
import { swungOf, timedCombo } from './comboOf';

/** The shield gate's window, open from the start if the scenario says shields just broke (T-49). */
const windowOf = ({ gated }: Defence) =>
  gated === true ? { gate: { until: GATE_WINDOW, share: 1 } } : {};

const shareOf = (parts: readonly AimedPart[]) => parts.reduce((sum, { share }) => sum + share, 0);

/** How much of the shots that hit does so on a weak point: what a kill elsewhere is on as well. */
const weakPointOf = ({ strikes: [shot] }: Armed) => {
  const hit = (shot?.parts ?? []).filter(({ missBy = 0 }) => missBy === 0);
  const onWeak = hit.filter(({ part }) => part.bodyParts.includes('weakPoint'));
  return onWeak.length === 0 ? 0 : shareOf(onWeak) / shareOf(hit);
};

/** With casts in the fight, on-cast conditionals earn stacks from them, not stay as set (ABA-341). */
const castingIn = (conditionals: readonly Conditional[], isCasting: boolean): readonly InFight[] =>
  isCasting
    ? conditionals.map((each) =>
        each.trigger === 'onAbilityCast' ? { ...each, earnsInFight: true as const } : each,
      )
    : conditionals;

/** The firing mode built at each stack count of the build's switches, if some earn stacks. */
type Armable = {
  readonly loadout: Loadout;
  readonly arming: Arming;
  readonly armed: Armed;
  /** A module is cast in place of a reload (ABA-388). */
  readonly castsToReload: boolean;
};

/** Some switch earns stacks, or the casts at the cast rate add combo: Surging Dash's (ABA-543). */
const isSwitching = (conditionals: readonly Conditional[], loadout: Loadout, castRate: number) =>
  conditionals.some((each) => isEarning(each) || isPerShot(each)) ||
  (castRate > 0 && (loadout.combo?.onCast ?? 0) > 0);

const switchingOf = (scenario: Scenario, { loadout, arming, armed, castsToReload }: Armable) => {
  const { castRate = 0 } = scenario;
  // A group's own kills meet on-kill triggers in place of the kill rate (BIBLE §18).
  const killRate = scenario.group === undefined ? (scenario.killRate ?? 0) : 0;
  const conditionals = castingIn(loadout.collected.conditionals, castRate > 0 || castsToReload);
  if (!isSwitching(conditionals, loadout, castRate)) return undefined;
  const switching: Switching = {
    conditionals,
    armedAt: armedAtStacks(loadout, arming),
    weakPoint: weakPointOf(armed),
  };
  return {
    ...switching,
    ...(killRate > 0 ? { killEvery: 1 / killRate } : {}),
    ...(castRate > 0 ? { castEvery: 1 / castRate } : {}),
  };
};

/** What the firing mode fires: its attack, and a melee weapon's rotation or stance combo. */
const armingOf = (build: Scenario['build'], loadout: Loadout, base: Arming): Arming => {
  const { heavyAt, heavyOnOpportunity } = build;
  const { swung } = swungOf(build.stance, { ...loadout, attackId: base.attack.id });
  const stance = timedCombo(swung, loadout);
  return {
    ...base,
    ...(heavyAt === undefined ? {} : { heavyAt }),
    ...(heavyOnOpportunity === undefined ? {} : { heavyOnOpportunity }),
    ...(stance === undefined ? {} : { stance }),
  };
};

export type Setting = {
  readonly loadout: Loadout;
  readonly attackId: string;
  readonly roller: Roller;
};

/** The scenario's enemy, a group of one at its distance, as a fight starts (BIBLE §18). */
const aloneOf = (scenario: Scenario, { loadout, roller }: Omit<Setting, 'attackId'>): Foe => {
  const { library } = loadout;
  const { target, defence, stats } = enemyOf(scenario.enemy, library, loadout.collected);
  const fight = {
    target,
    defence: { ...defence, gated: false },
    most: fullOf(stats),
    library,
    enemy: enemyCaps(scenario, loadout),
    roller,
  };
  const fresh = {
    ...stateOf(defence.left),
    ...windowOf(defence),
    ...(defence.parts === undefined ? {} : { parts: defence.parts }),
  };
  const start = { ...fresh, ...startingOf(scenario, loadout, fresh) };
  // A built-in target, as the neutral dummy, is one of the rest.
  const role = roleOf(library.enemies.get(scenario.enemy.id) ?? {});
  return { id: scenario.enemy.id, fight, start, place: { x: 0, y: scenario.distance }, role };
};

/** The scenario's firing mode against its enemy, as a fight starts (BIBLE §9). */
export const setupOf = (
  scenario: Scenario,
  { loadout: given, attackId, roller }: Setting,
): Setup => {
  const { weapon } = given;
  const attack = must(
    weapon.attacks.find(({ id }) => id === attackId),
    'The metrics name one of its attacks',
  );
  const foe = aloneOf(scenario, { loadout: given, roller });
  const { target } = foe.fight;
  const aimed = { target, aim: scenario.aim, distance: scenario.distance };
  const arming = armingOf(scenario.build, given, { attack, aimed });
  const loadout = outOfForm(scenario.build, given, arming);
  const armed = armedOf(loadout, arming);
  const castReload = reloadCaster(given);
  const castsToReload = castReload !== undefined;
  const switching = switchingOf(scenario, { loadout, arming, armed, castsToReload });
  const incarnon = incarnonSetupOf(scenario.build, { loadout, arming });
  return {
    ...armed,
    ...(castReload === undefined ? {} : { castReload }),
    ...(switching === undefined ? {} : { switching }),
    ...(incarnon === undefined ? {} : { incarnon }),
    foes: [foe],
    roller,
  };
};
