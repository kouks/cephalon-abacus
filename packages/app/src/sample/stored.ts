import {
  DEFAULT_GRAPHS,
  DEFAULT_GROUP_GRAPHS,
  type Graph,
  SERIES_IDS,
  type SeriesId,
} from './layout';

/** Where the browser keeps the graphs, by version: a new shape gets a new key. */
export const STORAGE_KEY = 'abacus.sampleRun.graphs.v2';

/** What is fought: one enemy, or a battle group, each with graphs of its own (ABA-600). */
export type Against = 'one' | 'group';

const KEPT = {
  one: { key: STORAGE_KEY, graphs: DEFAULT_GRAPHS },
  group: { key: 'abacus.sampleRun.groupGraphs.v1', graphs: DEFAULT_GROUP_GRAPHS },
} as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isSeries = (value: unknown): value is SeriesId =>
  typeof value === 'string' && (SERIES_IDS as readonly string[]).includes(value);

/** A graph as it was kept, or nothing where it isn't one: what was kept may be anything. */
const graphOf = (value: unknown): Graph | undefined => {
  if (!isRecord(value)) return undefined;
  const { id, title, series } = value;
  if (typeof id !== 'string' || typeof title !== 'string' || !Array.isArray(series)) {
    return undefined;
  }
  return { id, title, series: series.filter(isSeries) };
};

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Graphs as the browser kept them or a link carried them, or none where any isn't one. */
export const graphsIn = (kept: unknown): readonly Graph[] | undefined => {
  if (!Array.isArray(kept)) return undefined;
  const graphs = kept.map(graphOf);
  return graphs.every((graph) => graph !== undefined) ? graphs : undefined;
};

/** The graphs the browser kept, or the default ones where it kept none it can read. */
export const loadGraphs = (
  storage: Pick<Storage, 'getItem'> | undefined,
  against: Against = 'one',
): readonly Graph[] =>
  graphsIn(parsed(storage?.getItem(KEPT[against].key) ?? '')) ?? KEPT[against].graphs;

/** Keeps the graphs in the browser; where it can't (private mode, full), they last the visit. */
export const saveGraphs = (
  storage: Pick<Storage, 'setItem'> | undefined,
  graphs: readonly Graph[],
  against: Against = 'one',
) => {
  try {
    storage?.setItem(KEPT[against].key, JSON.stringify(graphs));
  } catch {
    // Nothing to do: the graphs stay as they are on screen.
  }
};

/** The browser's storage, or none where it is blocked: reading it can throw. */
export const browserStorage = (): Storage | undefined => {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
};
