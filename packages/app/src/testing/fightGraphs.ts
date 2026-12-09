import type { Result, SimulationResult } from '@abacus/engine';

import type { Bar } from '@/graphs/series';
import type { FightEvent } from '@/graphs/events';
import { formatDamage, formatStat } from '@/format/numbers';
import { theme } from '@/theme/Theme.css';

import { sourcesOf } from './fightSources';

/**
 * shortcut: what the graphs draw, worked out from what `simulate` gives today (damage per 0.1 s,
 * 200 hit traces, the swaps): health as all layers less the damage, crit tiers as `evaluate`
 * expects them, reloads as long gaps between hits. ABA-184 gives the run in full; use that then.
 */

const TIERS = ['white', 'yellow', 'orange', 'red', 'red1', 'red2', 'red3'] as const;
/** Seconds each bar sums. */
const BIN = 0.5;

/** Each crit tier's share of a shot's direct damage, as `evaluate` expects it. */
const tierShares = (result: Result) => {
  const shares = TIERS.map(() => 0);
  const attack = result.byAttack.find(({ attackId }) => attackId === result.attackId);
  for (const { shot } of attack?.shots ?? []) {
    for (const { share, hit } of shot.hits) {
      for (const { tier, chance, total } of hit.tiers) {
        const index = Math.min(tier, TIERS.length - 1);
        shares[index] = (shares[index] ?? 0) + share * chance * total;
      }
    }
  }
  const sum = shares.reduce((a, b) => a + b, 0);
  return shares.map((share) => (sum > 0 ? share / sum : 0));
};

const binned = (values: readonly number[], step: number, index: number) =>
  values.slice((index * BIN) / step, ((index + 1) * BIN) / step).reduce((a, b) => a + b, 0);

/** A bar for each half second: its direct damage by crit tier, then its DoT, hatched in the colour of the status that ticked most. */
export const barsOf = (result: Result, fight: SimulationResult): readonly Bar[] => {
  const { series, lasted } = fight;
  const shares = tierShares(result);
  const dotColor = sourcesOf(fight)
    .slice(1)
    .sort((a, b) => b.value - a.value)[0]?.color;
  return Array.from({ length: Math.ceil(lasted / BIN) }, (_, index) => {
    const direct = binned(series.direct, series.step, index);
    const dot = binned(series.dot, series.step, index);
    const t = index * BIN;
    return {
      id: `bar-${String(index)}`,
      t,
      until: Math.min(t + BIN, lasted),
      label: `${formatStat(t)} s: ${formatDamage(direct)} direct, ${formatDamage(dot)} DoT`,
      segments: [
        ...TIERS.map((tier, i) => ({
          key: tier,
          value: direct * (shares[i] ?? 0),
          color: theme.color.crit[tier],
        })),
        { key: 'dot', value: dot, color: dotColor ?? theme.color.text.muted, isHatched: true },
      ].filter(({ value }) => value > 0),
    };
  });
};

/** All the enemy's layers, less what the fight dealt by each step. */
export const healthOf = ({ series, enemy }: SimulationResult) => {
  const most =
    (enemy?.health.value ?? 0) + (enemy?.shield.value ?? 0) + (enemy?.overguard.value ?? 0);
  let dealt = 0;
  const points = series.direct.map((direct, index) => {
    dealt += direct + (series.dot[index] ?? 0);
    return { t: (index + 1) * series.step, value: Math.max(0, most - dealt) };
  });
  return { most, points: [{ t: 0, value: most }, ...points] };
};

/** A value the traced hits carry, at each moment it changed. */
export const tracedOf = (
  fight: SimulationResult,
  read: (hit: SimulationResult['trace'][number]) => number | undefined,
) =>
  fight.trace.flatMap((hit, index) => {
    const value = read(hit);
    const before = fight.trace[index - 1];
    return value === undefined || (before !== undefined && read(before) === value)
      ? []
      : [{ t: hit.t, value }];
  });

/** Each switch of the build over time, its stacks a share of its most. */
export const uptimesOf = ({ trace, lasted }: SimulationResult) => {
  const names = [
    ...new Set(trace.flatMap(({ switches = [] }) => switches.map(({ source }) => source.name))),
  ];
  return names.map((name) => ({
    label: name,
    spans: trace.map((hit, index) => {
      const on = hit.switches?.find(({ source }) => source.name === name);
      const share = on === undefined ? 0 : Math.min(on.stacks / Math.max(on.maxStacks, 1), 1);
      return { t: hit.t, until: trace[index + 1]?.t ?? lasted, share };
    }),
  }));
};

/** Gaps between hits this many times the usual one are reloads. */
const RELOAD_GAP = 3;

const reloadsOf = ({ trace }: SimulationResult): readonly FightEvent[] => {
  const times = [...new Set(trace.map(({ t }) => t))];
  const gaps = times.slice(1).map((t, index) => t - (times[index] ?? 0));
  const usual = gaps.toSorted((a, b) => a - b)[Math.floor(gaps.length / 2)] ?? 0;
  return gaps.flatMap((gap, index) =>
    gap > usual * RELOAD_GAP
      ? [{ kind: 'reload' as const, t: times[index] ?? 0, until: times[index + 1] ?? 0 }]
      : [],
  );
};

/** The fight's reloads, Incarnon swaps, kills elsewhere and the enemy's death. */
export const eventsOf = (fight: SimulationResult, killRate = 0): readonly FightEvent[] => {
  const kills = killRate > 0 ? Math.floor(fight.lasted * killRate) : 0;
  return [
    ...reloadsOf(fight),
    ...(fight.swaps ?? []).map(({ at }) => ({ kind: 'incarnon' as const, t: at })),
    ...Array.from({ length: kills }, (_, index) => ({
      kind: 'kill' as const,
      t: (index + 1) / killRate,
    })),
    ...(fight.timeToKill === undefined ? [] : [{ kind: 'death' as const, t: fight.timeToKill }]),
  ].toSorted((a, b) => a.t - b.t);
};
