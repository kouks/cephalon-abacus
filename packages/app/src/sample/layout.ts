/** What a graph of the sample run can draw: bars stacked by part, or lines. */
export const SERIES = {
  crits: { label: 'Direct by crit tier', kind: 'bars' },
  types: { label: 'Direct by damage type', kind: 'bars' },
  reached: { label: 'Direct, target and splash', kind: 'bars' },
  dot: { label: 'DoT by status', kind: 'bars' },
  health: { label: 'Health', kind: 'line' },
  group: { label: 'Group’s health', kind: 'line' },
  target: { label: 'Target’s health', kind: 'line' },
  alive: { label: 'Enemies alive', kind: 'line' },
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

/** The same for a battle group, whose layers are its target's, the first three the default (ABA-600). */
const GROUP_TEMPLATES: readonly Graph[] = [
  { id: 'damage', title: 'Damage', series: ['reached', 'group'] },
  { id: 'dot', title: 'DoT by status', series: ['dot'] },
  { id: 'alive', title: 'Enemies alive', series: ['alive'] },
  { id: 'target', title: 'Target’s health', series: ['target'] },
  { id: 'types', title: 'Damage by type', series: ['types'] },
  { id: 'layers', title: 'Layers', series: ['overguard', 'shield', 'target'] },
  { id: 'gauge', title: 'Incarnon gauge', series: ['gauge'] },
  { id: 'combo', title: 'Combo', series: ['combo', 'tennokai'] },
];

export const DEFAULT_GROUP_GRAPHS = GROUP_TEMPLATES.slice(0, 3);

/** The templates of the fight on screen: a battle group's where the run has one. */
export const templatesOf = (has: readonly SeriesId[]) =>
  has.includes('alive') ? GROUP_TEMPLATES : TEMPLATES;

/** A graph the player puts together, its id `custom`, then `custom-2`. */
export const CUSTOM: Graph = { id: 'custom', title: 'Custom', series: [] };

/** Each splits the same direct damage, so stacked together they would count it twice. */
const SPLITS_DIRECT: readonly SeriesId[] = ['crits', 'types', 'reached'];

/** The series with one turned on, which turns off those that split the same damage, or off. */
export const withSeries = (series: readonly SeriesId[], id: SeriesId, isOn: boolean) => {
  const others = series.filter((each) => each !== id);
  if (!isOn) return others;
  const splits = SPLITS_DIRECT.includes(id) ? SPLITS_DIRECT : [];
  return [...others.filter((each) => !splits.includes(each)), id];
};

/** The templates that draw something the run has. */
export const templatesFor = (has: readonly SeriesId[]) =>
  templatesOf(has).filter(({ series }) => series.some((each) => has.includes(each)));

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
