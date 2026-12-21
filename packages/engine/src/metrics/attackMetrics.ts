import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import { buildAttack } from '@/build/buildAttack';
import type { Composition } from '@/build/composition/composeDamage';
import type { Loadout } from '@/build/loadout';
import type { AttackRates } from '@/build/stats/attackRates';
import type { AttackStats } from '@/build/stats/attackStats';
import type { PulseStack } from '@/resolve/dot/pulsesOf';
import type { ExpectedShot } from '@/resolve/expectedShot';
import { expectedShot } from '@/resolve/expectedShot';
import type { Defence } from '@/resolve/defence';
import type { Taken } from '@/resolve/taken';
import { metEnemy } from '@/resolve/statusTypes';
import type { Target } from '@/resolve/target';
import type { HitTrace } from '@/trace/hitTrace';

import type { BreakResult, Breaking } from './breakResults';
import { breakResultsOf } from './breakResults';
import { beforeNext, reloadThrowsOf } from './firingModes';

/** The four numbers of a firing mode (BIBLE §9). */
export type Headline = {
  /** One shot, with everything it sets off. */
  readonly perShot: number;
  /** Damage per second until the magazine is empty. */
  readonly burstDps: number;
  /** Damage per second with reloads. */
  readonly sustainedDps: number;
  /** With every round the weapon can carry. Infinite when it never runs out. */
  readonly lifetimeDamage: number;
};

export type AttackMetrics = Headline & {
  /** The same numbers for what its procs deal over time, which the others leave out (BIBLE §8). */
  readonly dot: Headline;
  readonly attackId: string;
  readonly name: string;
  readonly stats: AttackStats;
  readonly rates: AttackRates;
  /** Its damage by type, before and after quantization. */
  readonly composition: Composition;
  /** The shot itself, then those it sets off. */
  readonly shots: readonly { readonly attackId: string; readonly shot: ExpectedShot }[];
  /** What the layers the scenario says just broke give, with the statuses on the enemy (T-49). */
  readonly breaks: readonly BreakResult[];
};

export type Fight = {
  readonly target: Target;
  readonly defence: Defence;
  readonly aim: Scenario['aim'];
  readonly distance: number;
  /** What the statuses on the enemy do to the hits. Absent: nothing. */
  readonly taken?: readonly Taken[];
  /** How many status types are on it, which Condition Overload counts (BIBLE §5). Absent: none. */
  readonly statusTypes?: number;
  /** The stacks of each status on it, which hooks read (BIBLE §14). Absent: none. */
  readonly stacks?: ReadonlyMap<string, number>;
  /** The DoT stacks on it; each hit shows the pulses of those that tick on one. Absent: none. */
  readonly dots?: readonly PulseStack[];
  /** The enemy at the moment its layers broke, if the scenario says some just did. */
  readonly breaking?: Breaking;
};

/** N × (1 + max ammo ÷ magazine): the loaded magazine, and the rest in reserve. */
const shotsCarried = ({ magazine, maxAmmo }: AttackStats, { shotsPerMagazine }: AttackRates) =>
  magazine === undefined || maxAmmo === undefined
    ? Number.POSITIVE_INFINITY
    : shotsPerMagazine * (1 + maxAmmo.value / magazine.value);

/** The reloads with every round the weapon can carry: one for each magazine in reserve. */
const reloadsCarried = ({ magazine, maxAmmo }: AttackStats) =>
  magazine === undefined || maxAmmo === undefined
    ? Number.POSITIVE_INFINITY
    : maxAmmo.value / magazine.value;

type Rated = { readonly stats: AttackStats; readonly rates: AttackRates };

/** Its numbers, with what each reload throws where it throws something (ABA-459). */
const headline = (perShot: number, perReload: number, { stats, rates }: Rated): Headline => {
  const { effectiveFireRate: rate, shootingProportion: shooting, shotsPerMagazine } = rates;
  const burstDps = perShot * rate;
  const throwsOver = (reloads: number) => (perReload === 0 ? 0 : perReload * reloads);
  return {
    perShot,
    burstDps,
    sustainedDps: burstDps * shooting + throwsOver((rate * shooting) / shotsPerMagazine),
    lifetimeDamage:
      (perShot === 0 ? 0 : perShot * shotsCarried(stats, rates)) +
      throwsOver(reloadsCarried(stats)),
  };
};

/** The headline of the firing mode it is for, direct damage and DoT apart. */
export const headlineOf = ({
  perShot,
  burstDps,
  sustainedDps,
  lifetimeDamage,
  dot,
}: AttackMetrics) => ({
  perShot,
  burstDps,
  sustainedDps,
  lifetimeDamage,
  dot,
});

/** Every hit of a firing mode's shot, and the extra hits they make. */
export const tracesOf = ({ shots }: Pick<AttackMetrics, 'shots'>): readonly HitTrace[] =>
  shots.flatMap(({ shot }) =>
    shot.hits.flatMap(({ hit, extras }) => [hit.trace, ...extras.map((extra) => extra.hit.trace)]),
  );

/** What a firing mode does to a target on average, in closed form. */
export const attackMetrics = (loadout: Loadout, attack: Attack, fight: Fight): AttackMetrics => {
  const built = buildAttack(loadout, attack);
  const { stats, rates, composition } = built;
  const { taken = [], statusTypes = 0, stacks, breaking, ...at } = fight;
  const shotsOf = (attacks: readonly Attack[], reach = stats.range) =>
    attacks.map((fired) => {
      const buildFor: Parameters<typeof expectedShot>[0]['buildFor'] = (bodyParts) =>
        metEnemy(buildAttack(loadout, fired, { bodyParts }), { taken, statusTypes, stacks });
      return { attackId: fired.id, shot: expectedShot({ buildFor, ...at, reach }) };
    });
  const every = 1 / (rates.effectiveFireRate * rates.shootingProportion);
  const shots = shotsOf(beforeNext(attack, loadout.weapon, every));
  const throws = reloadThrowsOf(loadout.weapon);
  const thrown = throws[0] && shotsOf(throws, buildAttack(loadout, throws[0]).stats.range);
  const sum = (of: typeof shots | undefined, key: 'total' | 'dot') =>
    (of ?? []).reduce((all, { shot }) => all + shot[key], 0);
  const perShot = sum(shots, 'total');
  const dot = headline(sum(shots, 'dot'), sum(thrown, 'dot'), built);
  const { id: attackId, name } = attack;
  return {
    attackId,
    name,
    ...headline(perShot, sum(thrown, 'total'), built),
    dot,
    stats,
    rates,
    composition,
    shots,
    breaks: breaking === undefined ? [] : breakResultsOf(built, breaking),
  };
};
