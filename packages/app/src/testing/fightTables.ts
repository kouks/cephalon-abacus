import type { SimulationResult } from '@abacus/engine';

import {
  countCell,
  damageCell,
  secondsCell,
  shareCell,
  type TableColumn,
  type TableRow,
  textCell,
} from '@/graphs/table';

import { sourcesOf } from './fightSources';
import { library } from './library';

/**
 * shortcut: the tables' rows worked out from what `simulate` gives today, its 200 traced hits and
 * ticks; ABA-184 gives the run in full, and the app builds them from that.
 */

const statusName = (status: string) => library.statuses.get(status)?.name ?? status;

type Instance = { t: number; name: string; hits: number; damage: number; isTick: boolean };

/** The traced hits by instance: a shot's pellets, an extra hit, the ticks of one pulse. */
const instancesOf = ({ trace, ticks }: SimulationResult) => {
  const byKey = new Map<string, Instance>();
  const add = (key: string, made: () => Omit<Instance, 'hits' | 'damage'>, dealt: number) => {
    const instance = byKey.get(key) ?? { ...made(), hits: 0, damage: 0 };
    byKey.set(key, { ...instance, hits: instance.hits + 1, damage: instance.damage + dealt });
  };
  let shots = 0;
  for (const hit of trace) {
    const dealt = [...hit.perType.values()].reduce((a, b) => a + b, 0);
    add(
      `${String(hit.t)} ${hit.extraOf?.id ?? 'shot'}`,
      () => ({
        t: hit.t,
        name:
          hit.extraOf === undefined
            ? `Shot ${String((shots += 1))}`
            : `Extra hit · ${hit.extraOf.name}`,
        isTick: false,
      }),
      dealt,
    );
  }
  for (const tick of ticks) {
    add(
      `${String(tick.t)} ${tick.status}`,
      () => ({
        t: tick.t,
        name: `${statusName(tick.status)} pulse`,
        isTick: true,
      }),
      tick.damage * tick.share,
    );
  }
  return [...byKey.values()].toSorted((a, b) => a.t - b.t);
};

export const HIT_COLUMNS: readonly TableColumn[] = [
  { id: 'time', label: 'Time', isNumeric: true },
  { id: 'instance', label: 'Instance', isRowHeader: true },
  { id: 'hits', label: 'Hits' },
  { id: 'damage', label: 'Damage', isNumeric: true },
  { id: 'health', label: 'Health after', isNumeric: true },
];

/** Each instance, what it dealt, and what the enemy had left after it. */
export const hitRowsOf = (fight: SimulationResult): readonly TableRow[] => {
  const { enemy } = fight;
  let left =
    (enemy?.health.value ?? 0) + (enemy?.shield.value ?? 0) + (enemy?.overguard.value ?? 0);
  return instancesOf(fight).map((instance, index) => {
    left = Math.max(0, left - instance.damage);
    return {
      id: `hit-${String(index)}`,
      cells: {
        time: secondsCell(instance.t),
        instance: textCell(instance.name),
        hits: instance.isTick
          ? countCell(instance.hits, 'tick', 'ticks')
          : countCell(instance.hits, 'hit', 'hits'),
        damage: damageCell(instance.damage),
        health: damageCell(left),
      },
    };
  });
};

export const SOURCE_COLUMNS: readonly TableColumn[] = [
  { id: 'source', label: 'Source', isRowHeader: true },
  { id: 'damage', label: 'Damage', isNumeric: true },
  { id: 'share', label: 'Share', isNumeric: true },
];

export const sourceRowsOf = (fight: SimulationResult): readonly TableRow[] => {
  const sources = sourcesOf(fight);
  const total = sources.reduce((sum, { value }) => sum + value, 0);
  return sources.map(({ id, label, value }) => ({
    id,
    cells: {
      source: textCell(label),
      damage: damageCell(value),
      share: shareCell(total > 0 ? value / total : 0),
    },
  }));
};
