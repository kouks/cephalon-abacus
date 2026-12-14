import { array, int, literal, object, record, string, union } from 'zod';

import { polaritySchema } from '@abacus/data/schema/module';
import { moduleInstanceSchema, scenarioSchema } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { browserStorage } from '@/sample/stored';
import { showToast } from '@/ui/toasts';

import { COMPARE } from './buildTabs';
import { type Builds, buildsOn, DEFAULT_BUILDS } from './builds';
import { keptCompared, MOST_COMPARED } from './compared';

/** Where the browser keeps the build screen, by version: a new shape gets a new key. */
export const BUILDS_KEY = 'abacus.builds.v1';

const scenario = scenarioSchema.unwrap();
const slotsSchema = record(string(), moduleInstanceSchema);

const buildSchema = object({
  id: string(),
  name: string(),
  label: string().exactOptional(),
  build: scenario.shape.build,
  slots: slotsSchema,
  polarities: record(string(), union([polaritySchema, literal('none')])).exactOptional(),
  warframe: object({
    aura: moduleInstanceSchema.exactOptional(),
    arcane1: moduleInstanceSchema.exactOptional(),
    arcane2: moduleInstanceSchema.exactOptional(),
  }).exactOptional(),
  buffs: array(moduleInstanceSchema).exactOptional(),
});

/** The build screen's state as the browser keeps it, and as a link carries it. */
export const buildsSchema = object({
  builds: array(buildSchema).min(1),
  selected: string(),
  nextId: int().positive(),
  shared: scenario.omit({ build: true }),
  compared: object({
    colours: record(
      string(),
      int()
        .min(0)
        .max(MOST_COMPARED - 1),
    ),
    baseline: string().exactOptional(),
  }).exactOptional(),
});

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * What was kept, its build on screen one it has, its next id one no build has yet, and its
 * compared builds ones it has.
 */
const settled = ({ builds, shared, ...state }: Builds): Builds => {
  const ids = builds.map(({ id }) => id);
  const selected = state.selected === COMPARE || ids.includes(state.selected);
  const nextId = Math.max(state.nextId, ...ids.map((id) => Number(id) + 1).filter(Number.isFinite));
  const compared = keptCompared({ builds, ...state });
  return {
    builds,
    shared,
    selected: selected ? state.selected : (ids[0] ?? ''),
    nextId,
    ...(compared !== undefined && { compared }),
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

/**
 * What the build screen starts with: the builds the browser kept, a bare Felarx without them, and
 * a new build after them on a weapon the landing page picked.
 */
export const startingBuilds = (
  weapon: Pick<Weapon, 'id' | 'name'> | undefined,
  storage: Pick<Storage, 'getItem'> | undefined = browserStorage(),
): Builds => {
  const kept = loadBuilds(storage);
  return weapon === undefined ? (kept ?? DEFAULT_BUILDS) : buildsOn(weapon, kept);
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
