import { array, int, literal, number, object, record, string, union, type output } from 'zod';

import { polaritySchema } from '@abacus/data/schema/module';
import { moduleInstanceSchema, scenarioSchema } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { browserStorage } from '@/sample/stored';
import { showToast } from '@/ui/toasts';

import { ordered } from './archive';
import { type Builds, buildsOn, DEFAULT_BUILDS, labelBuild } from './builds';
import { MOST_COMPARED } from './compared';
import { keptComparisons } from './keptComparisons';
import { warframeSchema } from './warframe';

/** Where the browser keeps the build screen, by version: a new shape gets a new key. */
export const BUILDS_KEY = 'abacus.builds.v1';

const scenario = scenarioSchema.unwrap();
/** What a build and a comparison both have: an id, a label, and a target of its own (ABA-585). */
const tabSchema = object({
  id: string(),
  label: string().exactOptional(),
  target: scenario.pick({ enemy: true, aim: true, distance: true, group: true }).exactOptional(),
});

const buildSchema = tabSchema.extend({
  name: string(),
  build: scenario.shape.build,
  slots: record(string(), moduleInstanceSchema),
  polarities: record(string(), union([polaritySchema, literal('none')])).exactOptional(),
  headshots: number().min(0).max(1).exactOptional(),
  warframe: warframeSchema.exactOptional(),
  pieces: array(moduleInstanceSchema).exactOptional(),
  buffs: array(moduleInstanceSchema).exactOptional(),
});

const comparedSchema = object({
  colours: record(
    string(),
    int()
      .min(0)
      .max(MOST_COMPARED - 1),
  ),
  baseline: string().exactOptional(),
});

/**
 * The build screen's state as the browser keeps it, and as a link carries it: its comparisons
 * (ABA-486), or from before them the one Compare tab's builds.
 */
export const buildsSchema = object({
  builds: array(buildSchema).min(1),
  selected: string(),
  nextId: int().positive(),
  shared: scenario.omit({ build: true }),
  comparisons: array(tabSchema.extend({ compared: comparedSchema })).exactOptional(),
  compared: comparedSchema.exactOptional(),
  archived: array(string()).exactOptional(),
});

/** The archived ids of tabs there are, a build left shown where every build was (ABA-490). */
const keptArchive = (
  archived: readonly string[],
  builds: readonly string[],
  tabs: readonly string[],
) => {
  const there = archived.filter((id) => tabs.includes(id));
  return builds.some((id) => !there.includes(id)) ? there : there.filter((id) => id !== builds[0]);
};

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * What was kept, its next id one no build or comparison has yet, its comparisons of builds it has,
 * and its tab on screen one it has, not archived, as one kept before ABA-501 may be.
 */
const settled = ({ builds, shared, ...state }: output<typeof buildsSchema>): Builds => {
  const ids = builds.map(({ id }) => id);
  const numbers = [...ids, ...(state.comparisons ?? []).map(({ id }) => id.slice(1))];
  const nextId = Math.max(
    state.nextId,
    ...numbers.map((id) => Number(id) + 1).filter(Number.isFinite),
  );
  const kept = keptComparisons({ ...state, builds, nextId });
  const tabs = [...ids, ...kept.comparisons.map(({ id }) => id)];
  const archived = keptArchive(state.archived ?? [], ids, tabs);
  const shown = tabs.filter((id) => !archived.includes(id));
  return {
    builds: ordered(builds, archived),
    shared,
    selected: shown.includes(kept.selected) ? kept.selected : (shown[0] ?? ''),
    nextId: kept.nextId,
    ...(kept.comparisons.length > 0 && { comparisons: ordered(kept.comparisons, archived) }),
    ...(archived.length > 0 && { archived }),
  };
};

/** Builds as the browser kept them or a link carried them, or none where they aren't any. */
export const buildsIn = (kept: unknown): Builds | undefined => {
  const builds = buildsSchema.safeParse(kept);
  return builds.success ? settled(builds.data) : undefined;
};

/** The build screen the browser kept, or none where it kept none it can read. */
export const loadBuilds = (storage: Pick<Storage, 'getItem'> | undefined): Builds | undefined =>
  buildsIn(parsed(storage?.getItem(BUILDS_KEY) ?? ''));

/** Keeps the build screen in the browser; where it can't (blocked, full), it lasts the visit. */
export const saveBuilds = (storage: Pick<Storage, 'setItem'> | undefined, state: Builds) => {
  try {
    storage?.setItem(BUILDS_KEY, JSON.stringify(state));
  } catch {
    // Nothing to do: the builds stay as they are on screen.
  }
};

/** The weapon the landing page picked for a new build, and the name typed for it (ABA-488). */
export type Started = Pick<Weapon, 'id' | 'name'> & { readonly label?: string };

/**
 * What the build screen starts with: the builds the browser kept, a bare Felarx without them, and
 * a new build after them on a weapon the landing page picked, labelled as typed.
 */
export const startingBuilds = (
  weapon: Started | undefined,
  storage: Pick<Storage, 'getItem'> | undefined = browserStorage(),
): Builds => {
  const kept = loadBuilds(storage);
  if (weapon === undefined) return kept ?? DEFAULT_BUILDS;
  const started = buildsOn(weapon, kept);
  const label = weapon.label?.trim() ?? '';
  return label === '' ? started : labelBuild(started, started.selected, label);
};

/** Keeps the builds, and says what of them the library lacked, where it lacked anything. */
export const keepBuilds = (state: Builds, dropped: readonly string[]) => {
  saveBuilds(browserStorage(), state);
  if (dropped.length === 0) return;
  showToast({
    title: 'Some of your builds are gone from the library',
    description: `Left out: ${dropped.join(', ')}.`,
  });
};
