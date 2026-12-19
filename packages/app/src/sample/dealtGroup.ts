import { VALUE_ORDER } from '@abacus/data/schema/group';

import { type Dealt, type Line, sum } from './dealtIn';
import { type Foe, foesOf } from './foes';
import { REACHED, reachedIn } from './reached';

type Taken = ReturnType<typeof reachedIn>[number]['asTarget'];

const KINDS = [
  { id: 'direct', label: 'Direct hits' },
  { id: 'dot', label: 'DoT' },
] as const;

const totalOf = ({ direct, dot }: Taken) => direct + dot;

/** A line of what some enemies took, opening to its hits and its DoT, each with how many it reached. */
const lineOf = (
  base: Pick<Line, 'id' | 'label' | 'color' | 'foe'>,
  taken: readonly Taken[],
): Line => {
  const of = (read: (each: Taken) => number) => {
    const amounts = taken.map(read);
    return { amount: sum(amounts), enemies: amounts.filter((amount) => amount > 0).length };
  };
  return {
    ...base,
    ...of(totalOf),
    children: KINDS.map(({ id, label }) => ({
      ...{ id: `${base.id}-${id}`, label },
      ...(base.color !== undefined && { color: base.color }),
      ...of((each) => each[id]),
    })).filter(({ amount }) => amount > 0),
  };
};

/** The target, then splash, each opening to its hits and its DoT (ABA-600). */
export const byReached = ({ fight, range }: Dealt): readonly Line[] => {
  const taken = reachedIn(fight, range);
  return REACHED.map(({ id, label, color }) =>
    lineOf(
      { id, label, color },
      taken.map((each) => each[id]),
    ),
  );
};

/** Eximus, then the heavy, then the rest, by kind, the nearest first: "Kuva Lancer 1", "Kuva Lancer 2". */
export const inOrder = (one: Pick<Foe, 'role' | 'name'>, other: Pick<Foe, 'role' | 'name'>) =>
  VALUE_ORDER.indexOf(one.role) - VALUE_ORDER.indexOf(other.role) ||
  one.name.localeCompare(other.name, 'en', { numeric: true });

/** Each enemy, by name, opening to its hits and its DoT (ABA-600). */
export const byEnemy = ({ fight, range, library }: Dealt): readonly Line[] => {
  const { group } = fight.timeline;
  if (group === undefined) return [];
  const taken = reachedIn(fight, range);
  return foesOf(group, library)
    .toSorted(inOrder)
    .flatMap((foe) => {
      const own = taken[foe.index];
      const base = { id: `enemy-${String(foe.index)}`, label: foe.name, foe };
      return own === undefined ? [] : [lineOf(base, [own.asTarget, own.splash])];
    });
};
