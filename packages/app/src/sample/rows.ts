import type { Library } from '@abacus/data/load/library';
import type { SimulationResult, Step } from '@abacus/engine';

/** What a run's rows are of: the buffs that earn stacks, and the statuses on the enemy. */
type RowKind = 'buffs' | 'debuffs';

/** A row of a graph: a buff or status, and each stretch of the run at its stacks, as a share of its most. */
export type Row = {
  readonly key: string;
  readonly label: string;
  readonly spans: readonly { readonly t: number; readonly until: number; readonly share: number }[];
};

const spansOf = (steps: readonly Step[], lasted: number, most: number) =>
  steps.map(({ t, value }, index) => ({
    t,
    until: steps[index + 1]?.t ?? lasted,
    share: most > 0 ? Math.min(value / most, 1) : 0,
  }));

/** The most stacks a status takes, or, where it takes any number, the most the run saw. */
const mostOf = (status: string, steps: readonly Step[], library: Library) => {
  const stacking = library.statuses.get(status)?.stacking;
  return stacking?.kind === 'capped'
    ? stacking.most
    : Math.max(1, ...steps.map(({ value }) => value));
};

/** The run's rows: each switch that earns stacks for buffs, each status for debuffs. */
export const rowsOf = (
  { timeline, lasted }: SimulationResult,
  kinds: readonly RowKind[],
  library: Library,
): readonly Row[] => [
  ...(kinds.includes('buffs') ? timeline.switches : []).map(({ key, source, most, steps }) => ({
    key,
    label: source.name,
    spans: spansOf(steps, lasted, most),
  })),
  ...(kinds.includes('debuffs') ? timeline.statuses : []).map(({ status, steps }) => ({
    key: status,
    label: library.statuses.get(status)?.name ?? status,
    spans: spansOf(steps, lasted, mostOf(status, steps, library)),
  })),
];
