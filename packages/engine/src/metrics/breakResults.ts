import type { Scenario } from '@abacus/data/schema/scenario';

import type { BuiltAttack } from '@/build/buildAttack';
import type { Loadout } from '@/build/loadout';
import type { EnemyStats } from '@/enemy/scaleEnemy';
import type { LayersLeft } from '@/resolve/applyHit';
import type { Defence } from '@/resolve/defence';
import { fullOf, layerLeft } from '@/resolve/defence';
import { attackerSide } from '@/resolve/dot/tick';
import type { TickOnLayers } from '@/resolve/dot/tickOnLayers';
import { tickOnLayers } from '@/resolve/dot/tickOnLayers';
import { tickTimes } from '@/resolve/dot/tickTimes';
import { EXPECTED_ROLLER } from '@/resolve/roller';
import { withTaken } from '@/resolve/taken';
import type { Target } from '@/resolve/target';
import type { Break } from '@/timeline/breakProcs';
import { breakHitOf, breaksOf, procSeedOf } from '@/timeline/breakProcs';
import type { Broken } from '@/timeline/broken';
import type { EnemyState } from '@/timeline/enemyState';
import { takenFrom } from '@/timeline/enemyState';
import type { Fight } from '@/timeline/pellet';

import { enemyCaps } from './enemyCaps';
import { startingOf } from './enemyStatuses';

/** What a layer's break gives with a status on the enemy that gives a proc for it (T-49). */
export type BreakResult = Pick<Break, 'layer' | 'status'> & {
  /** The hit, in full on the layer it meets. */
  readonly hit: TickOnLayers;
  /** Its proc's first tick, at once: in the shield gate's window if the shields broke. */
  readonly first: TickOnLayers;
  /** Its proc's ticks after that, on the enemy as the first left it. */
  readonly tick: TickOnLayers;
  /** How many times the proc ticks, the first among them. */
  readonly ticks: number;
};

/** The enemy at the moment its layers broke, as the scenario has it. */
export type Breaking = {
  readonly state: EnemyState;
  readonly fight: Fight;
  readonly broken: Broken;
};

type Enemy = {
  readonly target: Target;
  readonly defence: Defence;
  readonly stats: EnemyStats | undefined;
};

/** The enemy whose layers the scenario says just broke, or none if it says none did. */
export const breakingOf = (
  scenario: Scenario,
  loadout: Pick<Loadout, 'library' | 'collected'>,
  { target, defence, stats }: Enemy,
): Breaking | undefined => {
  const { broken = [] } = scenario.enemy;
  if (broken.length === 0) return undefined;
  const { library } = loadout;
  const fresh = { at: 0, left: defence.left, statuses: new Map() };
  const state = { ...fresh, ...startingOf(scenario, loadout, fresh) };
  const enemy = enemyCaps(scenario, loadout);
  const fight = { target, defence, most: fullOf(stats), library, enemy, roller: EXPECTED_ROLLER };
  const of = (layer: keyof Broken) => (broken.includes(layer) ? 1 : 0);
  return { state, fight, broken: { overguard: of('overguard'), shield: of('shield') } };
};

/** One break's hit, then its proc's first tick and those after it, each on what the last left. */
const resultOf = (built: BuiltAttack, broke: Break, { state, fight }: Breaking): BreakResult => {
  const { seed, hit } = breakHitOf(state, broke, { built, fight });
  const { procTotals, assumptions } = built;
  const seeded = procSeedOf(seed, { built, fight }, broke.dot);
  const attacker = attackerSide(broke.dot, seeded, {
    procTotals,
    assumptions,
    target: fight.target,
  });
  const taken = withTaken(built, takenFrom(state, fight.library));
  const tickOn = (left: LayersLeft, gated: boolean) => {
    const defence = { ...fight.defence, left, layer: layerLeft(left), gated };
    return tickOnLayers(broke.dot, attacker, { built: taken, target: fight.target, defence });
  };
  const first = tickOn(hit.applied.left, broke.layer === 'shield');
  const tick = tickOn(first.applied.left, false);
  const ticks = tickTimes(broke.dot, built.stats.statusDuration.value, assumptions).length;
  return { layer: broke.layer, status: broke.status, hit, first, tick, ticks };
};

/**
 * What the layers the scenario says just broke give, with the statuses on the enemy (BIBLE §8,
 * T-49): Magnetic's hit and its Electricity proc, as `simulate` lands them, each on its own.
 */
export const breakResultsOf = (built: BuiltAttack, breaking: Breaking): readonly BreakResult[] =>
  breaksOf(breaking.state, breaking.broken, { built, fight: breaking.fight }).map((broke) =>
    resultOf(built, broke, breaking),
  );
