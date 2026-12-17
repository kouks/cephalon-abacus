/** What a graph of the sample run can draw: bars stacked by part, or lines. */
export const SERIES = {
  crits: { label: 'Direct by crit tier', kind: 'bars' },
  types: { label: 'Direct by damage type', kind: 'bars' },
  dot: { label: 'DoT by status', kind: 'bars' },
  health: { label: 'Health', kind: 'line' },
  shield: { label: 'Shields', kind: 'line' },
  overguard: { label: 'Overguard', kind: 'line' },
  armor: { label: 'Armor', kind: 'line' },
  gauge: { label: 'Incarnon gauge', kind: 'line' },
  magazine: { label: 'Magazine', kind: 'line' },
  combo: { label: 'Combo counter', kind: 'line' },
  tennokai: { label: 'Tennokai opportunity', kind: 'line' },
} as const;

export type SeriesId = keyof typeof SERIES;

export const SERIES_IDS = Object.keys(SERIES) as SeriesId[];

/** A graph the player put together: its title and what it draws. */
export type Graph = {
  readonly id: string;
  readonly title: string;
  readonly series: readonly SeriesId[];
};

/** The graphs a player turns on and off, the first two the default. */
export const TEMPLATES: readonly Graph[] = [
  { id: 'damage', title: 'Damage', series: ['crits', 'health'] },
  { id: 'dot', title: 'DoT by status', series: ['dot'] },
  { id: 'types', title: 'Damage by type', series: ['types'] },
  { id: 'layers', title: 'Layers', series: ['overguard', 'shield', 'armor', 'health'] },
  { id: 'gauge', title: 'Incarnon gauge', series: ['gauge'] },
  { id: 'combo', title: 'Combo', series: ['combo', 'tennokai'] },
];

export const DEFAULT_GRAPHS = TEMPLATES.slice(0, 2);

/** A graph the player puts together, its id `custom`, then `custom-2`. */
export const CUSTOM: Graph = { id: 'custom', title: 'Custom', series: [] };

/** Both split the same direct damage, so stacked together they would count it twice. */
const EXCLUSIVE: Partial<Record<SeriesId, SeriesId>> = { crits: 'types', types: 'crits' };

/** The series with one turned on, which turns off the one that splits the same damage, or off. */
export const withSeries = (series: readonly SeriesId[], id: SeriesId, isOn: boolean) =>
  isOn
    ? [...series.filter((each) => each !== id && each !== EXCLUSIVE[id]), id]
    : series.filter((each) => each !== id);

/** The templates that draw something the run has. */
export const templatesFor = (has: readonly SeriesId[]) =>
  TEMPLATES.filter(({ series }) => series.some((each) => has.includes(each)));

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

/** The graphs with one swapped with the one below it. */
export const movedDown = (graphs: readonly Graph[], id: string): readonly Graph[] => {
  const below = graphs[graphs.findIndex((graph) => graph.id === id) + 1];
  return below === undefined ? graphs : movedUp(graphs, below.id);
};
