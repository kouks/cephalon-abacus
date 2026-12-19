import { counterWords } from '@/engine/multipliers';
import { counted } from '@/format/attackWords';
import { formatShort, formatSeconds, formatStat } from '@/format/numbers';

import type { debuffLanesOf } from './debuffLanes';
import type { buffLanesOf, weaponLaneOf } from './lanes';
import { type enemyLanesOf, groupRowsAt, type statusesOnOf } from './enemyLanes';
import { type Line, stacksAt, valueAt } from './lines';

const EPSILON = 1e-9;

/** The lanes shown, each group's absent where it is off. */
export type Lanes = {
  readonly weapon?: ReturnType<typeof weaponLaneOf>;
  /** A battle group's, each from its start until it died (ABA-602). */
  readonly enemies?: NonNullable<ReturnType<typeof enemyLanesOf>>;
  readonly buffs?: ReturnType<typeof buffLanesOf>;
  /** Whose statuses the debuffs are, of a battle group: its target's, or one enemy's (ABA-602). */
  readonly statusesOn?: NonNullable<ReturnType<typeof statusesOnOf>>;
  readonly debuffs?: ReturnType<typeof debuffLanesOf>;
  readonly layers?: readonly Line[];
  /** A melee weapon's combo counter, with the weapon (ABA-385). */
  readonly combo?: Line & { readonly comboMost: number | undefined };
  /** Tennokai opportunities, with the weapon (ABA-430). */
  readonly tennokai?: Line;
};

const isIn = (t: number, { t: from, until }: { t: number; until: number }) =>
  t >= from - EPSILON && t < until - EPSILON;

const stacksWords = (value: number) => `${formatStat(value)} ${value === 1 ? 'stack' : 'stacks'}`;

/** "magazine 3", or "magazine 3 from a Resupply cast" where a module was cast to load it (ABA-390). */
const magazineWords = (index: number, castBy: string | undefined) =>
  `magazine ${String(index + 1)}${castBy === undefined ? '' : ` from a ${castBy} cast`}`;

/**
 * "reloading, 3.35 s left", "swapping back, 0.8 s left", or "magazine 3, 4 shots fired", in its
 * Incarnon form where it is.
 */
const weaponAt = (weapon: NonNullable<Lanes['weapon']>, t: number) => {
  const reload = weapon.reloads.find((each) => isIn(t, each));
  if (reload !== undefined) return `${reload.doing}, ${formatSeconds(reload.until - t)} left`;
  const index = weapon.magazines.findIndex(({ t: from, until }) =>
    isIn(t, { t: from, until: until + EPSILON * 2 }),
  );
  const magazine = weapon.magazines[index];
  const fired = magazine?.shots.filter((shot) => shot <= t + EPSILON).length ?? 0;
  const form = weapon.forms.some((each) => isIn(t, each)) ? ', Incarnon form' : '';
  return `${magazineWords(index, magazine?.castBy)}, ${counted(fired, weapon.shot)} fired${form}`;
};

/** "Up, 1.2 s left" while a Tennokai opportunity is up, until it runs out or is taken, else "None". */
const opportunityWords = ({ points }: Line, t: number) => {
  if (stacksAt(points, t) <= 0) return 'None';
  const end = points.find((point) => point.t > t + EPSILON && point.value <= 0);
  return end === undefined ? 'Up' : `Up, ${formatSeconds(end.t - t)} left`;
};

/** What the weapon was doing, its combo counter in hits and its multiplier, and Tennokai. */
const weaponRows = ({ weapon, combo, tennokai }: Lanes, t: number) => [
  ...(weapon ? [{ key: 'weapon', label: weapon.label, value: weaponAt(weapon, t) }] : []),
  ...(combo
    ? [
        {
          key: 'combo',
          label: combo.label,
          value: counterWords(valueAt(combo.points, t), combo.comboMost),
        },
      ]
    : []),
  ...(tennokai
    ? [{ key: 'tennokai', label: tennokai.label, value: opportunityWords(tennokai, t) }]
    : []),
];

/** Every lane at a moment: what the weapon was doing, who a group's target was, each buff's and status's stacks, each layer's left. */
export const readingAt = (lanes: Lanes, t: number) => {
  const { buffs = [], debuffs = [], layers = [] } = lanes;
  return {
    title: `At ${formatSeconds(t)}`,
    sections: [
      { id: 'weapon', rows: weaponRows(lanes, t) },
      { id: 'enemies', rows: lanes.enemies ? groupRowsAt(lanes.enemies, t) : [] },
      {
        id: 'buffs',
        rows: buffs.map(({ key, label, most, steps }) => {
          const value = stacksAt(steps, t);
          return {
            key,
            label,
            value: most === 1 ? (value > 0 ? 'on' : 'off') : stacksWords(value),
          };
        }),
      },
      {
        id: 'debuffs',
        rows: debuffs.map(({ key, label, color, steps }) => ({
          key,
          label,
          color,
          value: stacksWords(stacksAt(steps, t)),
        })),
      },
      {
        id: 'layers',
        rows: layers.map(({ id, label, color, points }) => ({
          key: id,
          label,
          color,
          value: formatShort(valueAt(points, t)),
        })),
      },
    ].filter(({ rows }) => rows.length > 0),
  };
};
