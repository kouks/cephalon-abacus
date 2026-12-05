import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Assumptions } from '@/assumptions';
import { buildAttack } from '@/build/buildAttack';
import type { Loadout } from '@/build/loadout';
import { makeLoadout } from '@/build/loadout';
import type { Defence } from '@/resolve/defence';
import { fullOf } from '@/resolve/defence';
import type { Roller } from '@/resolve/roller';
import { drawingRoller, EXPECTED_ROLLER } from '@/resolve/roller';
import { seededDraws, seedsFrom } from '@/resolve/seeded';
import type { HitTrace, TickTrace } from '@/trace/hitTrace';
import { cycleOf } from '@/timeline/cycle';
import { stateOf } from '@/timeline/enemyState';
import type { Fought } from '@/timeline/fight';
import { fightUntil } from '@/timeline/fight';
import { GATE_WINDOW } from '@/timeline/gate';
import type { Series } from '@/timeline/series';
import { damageOf, sampleTraces, seriesOf, tickDamageOf } from '@/timeline/series';
import { comboSetupOf } from '@/timeline/combo';
import { rotationSetupOf } from '@/timeline/rotation';
import { strikesOf } from '@/timeline/strikes';

import type { BuildMetrics } from './buildMetrics';
import { buildMetrics } from './buildMetrics';
import { enemyOf } from './enemyOf';
import { enemyCaps, startingOf } from './enemyStatuses';
import type { Run, Spread } from './spread';
import { spreadOf } from './spread';

/** A fight over time against one enemy (BIBLE §9). */
export type Simulation = Pick<BuildMetrics, 'attackId' | 'layer' | 'enemy' | 'warnings'> & {
  /** Seconds until the enemy died. Absent: it lived through the fight. */
  readonly timeToKill?: number;
  /** How long the fight lasted: until the enemy died, or the scenario's duration. */
  readonly lasted: number;
  /** What the hits dealt, all told, as `evaluate` counts a shot. */
  readonly direct: number;
  /** What the procs' ticks dealt, all told, each on the enemy as it was then (BIBLE §8). */
  readonly dot: number;
  readonly series: Series;
  /** Hits of the fight, as many as are kept (MOST_TRACES), evenly spread. */
  readonly trace: readonly HitTrace[];
  /** Its ticks, as many as are kept, evenly spread. */
  readonly ticks: readonly TickTrace[];
  /** In Monte Carlo, how every run came out; the rest of the result is the first run. */
  readonly spread?: Spread;
};

/** The shield gate's window, open from the start if the scenario says shields just broke (T-49). */
const windowOf = ({ gated }: Defence) =>
  gated === true ? { gate: { until: GATE_WINDOW, share: 1 } } : {};

type Setting = { readonly loadout: Loadout; readonly attackId: string; readonly roller: Roller };

const setupOf = (scenario: Scenario, { loadout, attackId, roller }: Setting) => {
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
  const fresh = { ...stateOf(defence.left), ...windowOf(defence) };
  const aimed = { target, aim: scenario.aim, distance: scenario.distance };
  const combo = comboSetupOf(loadout, (at) => strikesOf(at, attack, aimed));
  const rotation = rotationSetupOf(scenario.build.heavyAt, { loadout, swing: attack, aimed });
  return {
    cycle: cycleOf(weapon, buildAttack(loadout, attack)),
    strikes: strikesOf(loadout, attack, aimed),
    ...(combo === undefined ? {} : { combo }),
    ...(rotation === undefined ? {} : { rotation }),
    fight,
    enemy: { ...fresh, ...startingOf(scenario, library, fresh) },
  };
};

type Body = Omit<Simulation, 'attackId' | 'layer' | 'enemy' | 'warnings' | 'spread'>;

/** What one fight did, until the enemy died or the duration was up. */
const bodyOf = (fought: Fought, duration: number): Body => {
  const { hits, ticks, diedAt } = fought;
  const lasted = diedAt ?? duration;
  return {
    ...(diedAt === undefined ? {} : { timeToKill: diedAt }),
    lasted,
    direct: hits.reduce((sum, hit) => sum + damageOf(hit), 0),
    dot: ticks.reduce((sum, tick) => sum + tickDamageOf(tick), 0),
    series: seriesOf(fought, lasted),
    trace: sampleTraces(hits.map(({ hit }) => hit.trace)),
    ticks: sampleTraces(ticks),
  };
};

const runOf = ({ direct, dot, lasted, timeToKill }: Body): Run => ({
  damage: direct + dot,
  lasted,
  ...(timeToKill === undefined ? {} : { timeToKill }),
});

/** Told how many of a Monte Carlo fight's runs are done, of how many, after each. */
export type Progress = (done: number, total: number) => void;

export type SimulationOptions = {
  readonly assumptions?: Partial<Assumptions> | undefined;
  readonly onProgress?: Progress | undefined;
};

/** Without a seed or a number of runs, Monte Carlo fights this many times from this seed. */
export const DEFAULT_RUNS = 200;
export const DEFAULT_SEED = 1;

/**
 * A build's firing mode against the scenario's enemy, from a full magazine until it dies or the
 * scenario's duration is up (BIBLE §9). In expected value, once; in Monte Carlo, as many times as
 * the scenario's runs, each with its own seed, and the result is the first run and the spread.
 */
export const simulation = (
  scenario: Scenario,
  library: Library,
  { assumptions = {}, onProgress }: SimulationOptions = {},
): Simulation => {
  const { attackId, layer, enemy, warnings } = buildMetrics(scenario, library, assumptions);
  const head = { attackId, layer, ...(enemy === undefined ? {} : { enemy }), warnings };
  const loadout = makeLoadout(scenario, library, assumptions);
  const fightWith = (roller: Roller) =>
    bodyOf(
      fightUntil(setupOf(scenario, { loadout, attackId, roller }), scenario.duration),
      scenario.duration,
    );
  if (scenario.mode === 'expected') return { ...head, ...fightWith(EXPECTED_ROLLER) };
  const { seed = DEFAULT_SEED, runs = DEFAULT_RUNS } = scenario;
  const bodies = seedsFrom(seed, runs).map((each, index) => {
    const body = fightWith(drawingRoller(seededDraws(each)));
    onProgress?.(index + 1, runs);
    return body;
  });
  const first = must(bodies[0], 'A Monte Carlo fight runs at least once');
  return { ...head, ...first, spread: spreadOf(bodies.map(runOf), { seed }) };
};
