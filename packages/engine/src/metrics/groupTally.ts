import type { Foe } from '@/timeline/foe';
import type { GroupRecord, Taken } from '@/timeline/groupRecord';

/** A group fight's record, with its enemies as they started. */
export type Recorded = GroupRecord & { readonly start: readonly Foe[] };

/** What layers lost, overkill out: of the target, and of every other enemy. */
export type Reached = { readonly asTarget: number; readonly splash: number };

/** One kind of a group's enemies (BIBLE §18): how many, how many died, and the median time to kill one. */
export type GroupKind = {
  readonly id: string;
  readonly count: number;
  readonly died: number;
  /** The median of their times to kill as the target. Absent: none died as the target. */
  readonly timeToKill?: number;
};

/** A group fight all told: over every run, a run's on average, and the median of every run's kills. */
export type GroupSummary = { readonly kinds: readonly GroupKind[]; readonly taken: Reached };

/** One group fight's own, which add up over runs: each enemy's kind and its time to kill, and what they took. */
export type GroupTally = {
  readonly enemies: readonly {
    readonly id: string;
    readonly hasDied: boolean;
    readonly timeToKill?: number;
  }[];
  readonly taken: Reached;
};

/** What an enemy's layers lost while it was the target, and while another was. */
export const reachedOf = ({ hit, tick, splash }: Taken): Reached => ({
  asTarget: hit + tick - splash,
  splash,
});

/**
 * Seconds from the weapon being ready to fire at an enemy, the retarget time after it became the
 * target, to its death. Absent: it died before, or not as the target.
 */
export const killTimeOf = ({ targets, foes }: GroupRecord, index: number) => {
  const targeted = targets.find(({ target }) => target === index);
  const diedAt = foes[index]?.diedAt;
  if (targeted === undefined || diedAt === undefined || diedAt < targeted.readyAt) return {};
  return { timeToKill: diedAt - targeted.readyAt };
};

const sumOf = (all: readonly Reached[]): Reached => ({
  asTarget: all.reduce((sum, { asTarget }) => sum + asTarget, 0),
  splash: all.reduce((sum, { splash }) => sum + splash, 0),
});

export const groupTallyOf = (group: Recorded): GroupTally => ({
  enemies: group.start.map(({ id }, index) => ({
    id,
    hasDied: group.foes[index]?.diedAt !== undefined,
    ...killTimeOf(group, index),
  })),
  taken: sumOf(group.foes.map(({ taken }) => reachedOf(taken))),
});

/** The nearest-rank median, as the spread's. */
const medianOf = (values: readonly number[]) =>
  [...values].sort((one, other) => one - other)[Math.max(Math.ceil(values.length / 2) - 1, 0)];

/** Every run's together, kinds in the order the first run has them. */
export const groupSummaryOf = (tallies: readonly GroupTally[]): GroupSummary => {
  const runs = tallies.length;
  const byKind = Map.groupBy(
    tallies.flatMap(({ enemies }) => enemies),
    ({ id }) => id,
  );
  const { asTarget, splash } = sumOf(tallies.map(({ taken }) => taken));
  return {
    kinds: [...byKind].map(([id, each]) => {
      const median = medianOf(each.flatMap(({ timeToKill }) => timeToKill ?? []));
      return {
        id,
        count: each.length / runs,
        died: each.filter(({ hasDied }) => hasDied).length / runs,
        ...(median !== undefined && { timeToKill: median }),
      };
    }),
    taken: { asTarget: asTarget / runs, splash: splash / runs },
  };
};
