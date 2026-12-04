import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import { makeLoadout } from '@/build/loadout';
import type { Warning } from '@/build/types';
import type { EnemyStats } from '@/enemy/scaleEnemy';
import type { HitTrace } from '@/trace/hitTrace';

import type { AttackMetrics, Headline } from './attackMetrics';
import { attackMetrics, tracesOf } from './attackMetrics';
import { breakingOf } from './breakResults';
import {
  checkDetonations,
  checkLanding,
  checkLayer,
  checkMerged,
  checkMetrics,
  checkRange,
} from './checkMetrics';
import { enemyOf } from './enemyOf';
import { dotsOnEnemy } from './stackBuilds';
import { enemyStatuses } from './enemyStatuses';
import { firingModes } from './firingModes';
import type { Rotation } from './rotation';
import { rotationOf } from './rotation';

/** A build's headline numbers, and where they come from. */
export type BuildMetrics = Headline & {
  /** What its procs deal over time, which the others leave out (BIBLE §8). */
  readonly dot: Headline;
  /** The firing mode the headline is for. */
  readonly attackId: string;
  readonly byAttack: readonly AttackMetrics[];
  /** A melee rotation's numbers, if the scenario asks for one (BIBLE §12). */
  readonly rotation?: Rotation;
  /** The layer the hits meet. */
  readonly layer: Layer;
  /** The enemy at its level. Absent for the neutral dummy, which has no stats. */
  readonly enemy?: EnemyStats;
  /** Every hit of the headline's shot. */
  readonly trace: readonly HitTrace[];
  readonly warnings: readonly Warning[];
};

/** The headline of the firing mode it is for, direct damage and DoT apart. */
const headlineOf = ({ perShot, burstDps, sustainedDps, lifetimeDamage, dot }: AttackMetrics) => ({
  perShot,
  burstDps,
  sustainedDps,
  lifetimeDamage,
  dot,
});

/** The enemy the hits meet, as the scenario has it: its stats, statuses, DoT stacks and breaks. */
const fightOf = (scenario: Scenario, library: Library, assumptions: Partial<Assumptions>) => {
  const { enemy, aim, distance } = scenario;
  const { target, stats, defence } = enemyOf(enemy, library);
  const onEnemy = enemyStatuses(enemy, library, defence);
  const { dots, warnings } = dotsOnEnemy(scenario, { library, assumptions, defence });
  const breaking = breakingOf(scenario, library, { target, defence, stats });
  const fight = {
    ...{ target, defence, aim, distance, taken: onEnemy.taken, dots },
    ...(breaking === undefined ? {} : { breaking }),
  };
  return { fight, stats, warnings: [...onEnemy.warnings, ...warnings] };
};

export const buildMetrics = (
  scenario: Scenario,
  library: Library,
  assumptions: Partial<Assumptions> = {},
): BuildMetrics => {
  const { build, aim, distance } = scenario;
  const loadout = makeLoadout(scenario, library, assumptions);
  const { fight, stats, warnings } = fightOf(scenario, library, assumptions);
  const { target, defence } = fight;
  const byAttack = firingModes(loadout.weapon).map((attack) =>
    attackMetrics(loadout, attack, fight),
  );
  const asked = byAttack.find(({ attackId }) => attackId === build.attackId);
  const chosen = asked ?? must(byAttack[0], 'A weapon has a firing mode');
  const { attackId } = chosen;
  const { rotation, warnings: rotating } = rotationOf(
    { heavyAt: build.heavyAt, attackId },
    { loadout, fight },
  );
  return {
    attackId,
    ...headlineOf(chosen),
    byAttack,
    ...(rotation === undefined ? {} : { rotation }),
    layer: defence.layer,
    ...(stats === undefined ? {} : { enemy: stats }),
    trace: tracesOf(chosen),
    warnings: [
      ...loadout.collected.warnings,
      ...checkMetrics(scenario, { weapon: loadout.weapon, target, library }),
      ...checkLayer(defence.layer, stats),
      ...checkRange(byAttack, distance),
      ...checkLanding(byAttack, aim),
      ...checkMerged(byAttack, library),
      ...checkDetonations(byAttack, { ...library, spawns: loadout.collected.spawns }),
      ...warnings,
      ...rotating,
    ],
  };
};
