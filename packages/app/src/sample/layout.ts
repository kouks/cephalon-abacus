/** What a graph of the sample run can draw: bars stacked by part, lines, or a row each. */
export const SERIES = {
  crits: { label: 'Direct by crit tier', kind: 'bars' },
  types: { label: 'Direct by damage type', kind: 'bars' },
  dot: { label: 'DoT by status', kind: 'bars' },
  health: { label: 'Health', kind: 'line' },
  shield: { label: 'Shields', kind: 'line' },
  overguard: { label: 'Overguard', kind: 'line' },
  armor: { label: 'Armor', kind: 'line' },
  gauge: { label: 'Incarnon gauge', kind: 'line' },
  combo: { label: 'Combo multiplier', kind: 'line' },
  buffs: { label: 'Buffs', kind: 'rows' },
  debuffs: { label: 'Enemy debuffs', kind: 'rows' },
} as const;

export type SeriesId = keyof typeof SERIES;

export const SERIES_IDS = Object.keys(SERIES) as SeriesId[];

/** A graph the player put together: its title and what it draws. */
export type Graph = {
  readonly id: string;
  readonly title: string;
  readonly series: readonly SeriesId[];
};

/** The graphs a player can add, the first three the default; Custom starts empty. */
export const TEMPLATES: readonly Graph[] = [
  { id: 'damage', title: 'Damage', series: ['crits', 'dot', 'health'] },
  { id: 'buffs', title: 'Buffs', series: ['buffs'] },
  { id: 'debuffs', title: 'Enemy debuffs', series: ['debuffs'] },
  { id: 'types', title: 'Damage by type', series: ['types', 'dot'] },
  { id: 'layers', title: 'Layers', series: ['overguard', 'shield', 'health'] },
  { id: 'armor', title: 'Armor', series: ['armor'] },
  { id: 'gauge', title: 'Incarnon gauge', series: ['gauge'] },
  { id: 'combo', title: 'Combo', series: ['combo'] },
  { id: 'custom', title: 'Custom', series: [] },
];

export const DEFAULT_GRAPHS = TEMPLATES.slice(0, 3);

/** Both split the same direct damage, so stacked together they would count it twice. */
const EXCLUSIVE: Partial<Record<SeriesId, SeriesId>> = { crits: 'types', types: 'crits' };

/** The series a graph can add: those the run has, not on it yet, nor split twice. */
export const addableOf = (graph: Graph, has: readonly SeriesId[]) =>
  has.filter((id) => {
    const other = EXCLUSIVE[id];
    return !graph.series.includes(id) && (other === undefined || !graph.series.includes(other));
  });

/** The templates worth adding: not on screen yet, and drawing something the run has; Custom always. */
export const templatesFor = (graphs: readonly Graph[], has: readonly SeriesId[]) =>
  TEMPLATES.filter(
    ({ id, series }) =>
      series.length === 0 ||
      (!graphs.some((graph) => graph.id === id) && series.some((each) => has.includes(each))),
  );

/** A template's graph, its id one no graph has yet: `damage`, then `damage-2`. */
export const withGraph = (graphs: readonly Graph[], template: Graph): readonly Graph[] => {
  const taken = new Set(graphs.map(({ id }) => id));
  let count = 1;
  const idOf = () => (count === 1 ? template.id : `${template.id}-${String(count)}`);
  while (taken.has(idOf())) count += 1;
  return [...graphs, { ...template, id: idOf() }];
};

/** The graphs with one changed. */
export const withChanged = (
  graphs: readonly Graph[],
  id: string,
  change: (graph: Graph) => Graph,
): readonly Graph[] => graphs.map((graph) => (graph.id === id ? change(graph) : graph));

/** The graphs with one swapped with the one above it. */
export const movedUp = (graphs: readonly Graph[], id: string): readonly Graph[] => {
  const at = graphs.findIndex((graph) => graph.id === id);
  const above = graphs[at - 1];
  const graph = graphs[at];
  if (above === undefined || graph === undefined) return graphs;
  return [...graphs.slice(0, at - 1), graph, above, ...graphs.slice(at + 1)];
};
