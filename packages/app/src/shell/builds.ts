import type { Scenario } from '@abacus/data/schema/scenario';

import type { BuildTab } from './buildTabs';

/** A build on its tab. */
export type Build = BuildTab & { readonly build: Scenario['build'] };

/** The screen's state: the builds, the one on screen, and the target and run settings they share. */
export type Builds = {
  readonly builds: readonly Build[];
  /** A build's id, or `COMPARE`. */
  readonly selected: string;
  readonly nextId: number;
  readonly shared: Omit<Scenario, 'build'>;
};

const FELARX: Build = {
  id: '1',
  name: 'Felarx',
  build: {
    weaponId: 'felarx',
    modules: [],
    conditionals: { all: 'on', overrides: [] },
    elementOrder: [],
  },
};

/** What the screen starts with: a bare Felarx against the neutral dummy, in Monte Carlo. */
export const DEFAULT_BUILDS: Builds = {
  builds: [FELARX],
  selected: FELARX.id,
  nextId: 2,
  shared: {
    enemy: { id: 'neutral-dummy', level: 1, steelPath: false, modifiers: [] },
    aim: { head: 0, body: 1, missBy: 0 },
    distance: 10,
    duration: 20,
    mode: 'montecarlo',
  },
};

/** The build on screen, or the first while Compare is. */
export const shownBuild = ({ builds, selected }: Builds): Build =>
  builds.find(({ id }) => id === selected) ?? builds[0] ?? FELARX;

const withBuild = (state: Builds, build: Omit<Build, 'id'>): Builds => {
  const id = String(state.nextId);
  return {
    ...state,
    builds: [...state.builds, { ...build, id }],
    selected: id,
    nextId: state.nextId + 1,
  };
};

/** A new build, the default one, on screen. */
export const addBuild = (state: Builds): Builds => withBuild(state, FELARX);

/** A copy of a build, after the others, on screen. */
export const copyBuild = (state: Builds, id: string): Builds => {
  const build = state.builds.find((each) => each.id === id);
  return build === undefined ? state : withBuild(state, build);
};

export const renameBuild = (state: Builds, id: string, name: string): Builds => ({
  ...state,
  builds: state.builds.map((build) => (build.id === id ? { ...build, name } : build)),
});

/** Without a build, the first on screen if it was. The last one stays. */
export const removeBuild = (state: Builds, id: string): Builds => {
  const builds = state.builds.filter((build) => build.id !== id);
  if (builds.length === 0) return state;
  const selected = state.selected === id ? (builds[0]?.id ?? id) : state.selected;
  return { ...state, builds, selected };
};
