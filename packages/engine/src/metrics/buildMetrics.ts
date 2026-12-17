import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import type { Loadout } from '@/build/loadout';
import { makeLoadout } from '@/build/loadout';
import type { Warning } from '@/build/types';
import type { EnemyStats } from '@/enemy/scaleEnemy';
import type { HitTrace } from '@/trace/hitTrace';

import type { AttackMetrics, Fight, Headline } from './attackMetrics';
import { attackMetrics, headlineOf, tracesOf } from './attackMetrics';
import type { BurstFactor } from './burstFactors';
import { burstFactorsOf } from './burstFactors';
import { breakingOf } from './breakResults';
import {
  checkDetonations,
  checkLanding,
  checkLayer,
  checkMerged,
  checkMetrics,
  checkRange,
} from './checkMetrics';
import { effectiveHealth } from './effectiveHealth';
import { enemyOf } from './enemyOf';
import { dotsOnEnemy } from './stackBuilds';
import { statedStatuses, statusTypesOf } from './enemyStatuses';
import { firingModes } from './firingModes';
import type { Rotation } from './rotation';
import { rotationOf } from './rotation';
import { tennokaiLeftOut } from './rotationTennokai';
import type { StanceCombo } from './stanceCombo';
import { stanceOf } from './stanceCombo';
import { stanceResult } from './stanceHeadline';

/** A build's headline numbers, and where they come from. */
export type BuildMetrics = Headline & {
  /** What its procs deal over time, which the others leave out (BIBLE §8). */
  readonly dot: Headline;
  /** The factors of its burst DPS, whose product it is, and each one's share of its gain (BIBLE §15). */
  readonly burstFactors: readonly BurstFactor[];
  /** The firing mode the headline is for. */
  readonly attackId: string;
  readonly byAttack: readonly AttackMetrics[];
  /** A melee rotation's numbers, if the scenario asks for one (BIBLE §12). */
  readonly rotation?: Rotation;
  /**
   * A stance's combo, if the scenario asks for one (BIBLE §12). With a time, the headline is its:
   * a swing on average, and the combo's DPS.
   */
  readonly stance?: StanceCombo;
  /** The layer the hits meet. */
  readonly layer: Layer;
  /** The enemy at its level. Absent for the neutral dummy, which has no stats. */
  readonly enemy?: EnemyStats;
  /** What kills it from full, through its armor and the reduction the hits meet. Absent with `enemy`. */
  readonly effectiveHealth?: number;
  /** Every hit of the headline's shot, or of the stance's combo, at the time its swing starts. */
  readonly trace: readonly HitTrace[];
  readonly warnings: readonly Warning[];
};

/** The enemy the hits meet, as the scenario has it: its stats, statuses, DoT stacks and breaks. */
const fightOf = (scenario: Scenario, loadout: Loadout, assumptions: Partial<Assumptions>) => {
  const { enemy, aim, distance } = scenario;
  const { library, collected } = loadout;
  const { target, stats, defence } = enemyOf(enemy, library, collected);
  const onEnemy = statedStatuses(scenario, loadout, defence);
  const { dots, warnings } = dotsOnEnemy(scenario, { library, assumptions, defence });
  const breaking = breakingOf(scenario, loadout, { target, defence, stats });
  const statusTypes = statusTypesOf(onEnemy.stacks, enemy, library);
  const fight = {
    ...{ target, defence, aim, distance, taken: onEnemy.taken, statusTypes, dots },
    stacks: new Map(onEnemy.stacks),
    ...(breaking === undefined ? {} : { breaking }),
  };
  return { fight, stats, warnings: [...onEnemy.warnings, ...warnings] };
};

type Checked = {
  readonly loadout: Loadout;
  readonly fight: Fight;
  readonly byAttack: readonly AttackMetrics[];
  /** The firing mode the result is of, whose left-out notes alone are given (ABA-420). */
  readonly chosen: AttackMetrics;
  readonly stats: EnemyStats | undefined;
};

/** What doesn't work as written in the build, the enemy and the firing modes. */
const checksOf = (scenario: Scenario, { loadout, fight, byAttack, chosen, stats }: Checked) => {
  const { library, weapon, collected } = loadout;
  const { aim, distance } = scenario;
  return [
    ...collected.warnings,
    ...checkMetrics(scenario, { weapon, target: fight.target, library }),
    ...checkLayer(fight.defence.layer, stats),
    ...checkRange(byAttack, distance),
    ...checkLanding(byAttack, aim),
    ...checkMerged([chosen], library),
    ...checkDetonations([chosen], { ...library, spawns: collected.spawns }),
    ...tennokaiLeftOut(scenario.build, { loadout, attackId: chosen.attackId }),
  ];
};

/** The enemy at its level and what kills it, where it has stats. */
const enemyIn = (stats: EnemyStats | undefined, trace: readonly HitTrace[]) =>
  stats === undefined ? {} : { enemy: stats, effectiveHealth: effectiveHealth(stats, trace) };

export const buildMetrics = (
  scenario: Scenario,
  library: Library,
  assumptions: Partial<Assumptions> = {},
): BuildMetrics => {
  const { build } = scenario;
  const loadout = makeLoadout(scenario, library, assumptions);
  const { fight, stats, warnings } = fightOf(scenario, loadout, assumptions);
  const modes = firingModes(loadout.weapon);
  const byAttack = modes.map((attack) => attackMetrics(loadout, attack, fight));
  const asked = byAttack.find(({ attackId }) => attackId === build.attackId);
  const chosen = asked ?? must(byAttack[0], 'A weapon has a firing mode');
  const { attackId } = chosen;
  const attack = must(
    modes.find(({ id }) => id === attackId),
    'The firing mode',
  );
  const { stance, warnings: stancing } = stanceOf(build.stance, { loadout, fight, attack });
  const { rotation, warnings: rotating } = rotationOf(
    { heavyAt: build.heavyAt, attackId, stance: build.stance },
    { loadout, fight },
  );
  return {
    attackId,
    ...headlineOf(chosen),
    byAttack,
    ...(rotation === undefined ? {} : { rotation }),
    layer: fight.defence.layer,
    ...enemyIn(stats, tracesOf(chosen)),
    trace: tracesOf(chosen),
    ...stanceResult(stance, chosen),
    burstFactors: burstFactorsOf(chosen, attack, stance),
    warnings: [
      ...checksOf(scenario, { loadout, fight, byAttack, chosen, stats }),
      ...warnings,
      ...rotating,
      ...stancing,
    ],
  };
};
