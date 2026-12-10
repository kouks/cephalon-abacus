import type { Scenario } from '@abacus/data/schema/scenario';

import type { Library } from '@abacus/data/load/library';
import type { Weapon } from '@abacus/data/schema/weapon';

import { fittingOn, type Layout, modulesOf } from '@/mods/layout';

import type { BuildTab } from './buildTabs';

/** A build on its tab, and which slot each of its mods is in, which writes its modules. */
export type Build = BuildTab & { readonly build: Scenario['build']; readonly slots: Layout };

/** The screen's state: the builds, the one on screen, and the target and run settings they share. */
export type Builds = {
  readonly builds: readonly Build[];
  /** A build's id, or `COMPARE`. */
  readonly selected: string;
  readonly nextId: number;
  readonly shared: Omit<Scenario, 'build'>;
};

/** A bare build of a weapon. */
const bareOn = ({ id, name }: Pick<Weapon, 'id' | 'name'>): Omit<Build, 'id'> => ({
  name,
  build: {
    weaponId: id,
    modules: [],
    conditionals: { all: 'on', overrides: [] },
    elementOrder: [],
  },
  slots: {},
});

const FELARX: Build = { ...bareOn({ id: 'felarx', name: 'Felarx' }), id: '1' };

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

/** A new, bare build of the weapon, on screen. */
export const addBuild = (state: Builds, weapon: Weapon): Builds => withBuild(state, bareOn(weapon));

/** A copy of a build, after the others, on screen. */
export const copyBuild = (state: Builds, id: string): Builds => {
  const build = state.builds.find((each) => each.id === id);
  return build === undefined ? state : withBuild(state, build);
};

/** A build with a label after its weapon's name; an empty one leaves the weapon's name alone. */
export const labelBuild = (state: Builds, id: string, label: string): Builds => ({
  ...state,
  builds: state.builds.map((build) =>
    build.id === id ? { ...build, label: label.trim() } : build,
  ),
});

/** Without a build, the first on screen if it was. The last one stays. */
export const removeBuild = (state: Builds, id: string): Builds => {
  const builds = state.builds.filter((build) => build.id !== id);
  if (builds.length === 0) return state;
  const selected = state.selected === id ? (builds[0]?.id ?? id) : state.selected;
  return { ...state, builds, selected };
};

/** The build with its mods in these slots, its modules in slot order. */
export const withSlots = (build: Build, slots: Layout): Build => ({
  ...build,
  slots,
  build: { ...build.build, modules: modulesOf(slots) },
});

/**
 * The build on another weapon, its tab named for it, with the mods that fit it. What belongs to the
 * old one goes: its firing mode, evolutions, stance and combat settings. Its label stays.
 */
export const withWeapon = (build: Build, weapon: Weapon, library: Library): Build => {
  const { conditionals, elementOrder } = build.build;
  const moved = {
    ...build,
    name: weapon.name,
    build: { weaponId: weapon.id, modules: [], conditionals, elementOrder },
  };
  return withSlots(moved, fittingOn(build.slots, weapon, library));
};

/** The state with the build on screen changed. */
export const withShown = (state: Builds, next: Build): Builds => ({
  ...state,
  builds: state.builds.map((build) => (build.id === next.id ? next : build)),
});

/** The build tabs' props: the builds, the one on screen, and each action on them. */
export const tabsOf = (
  state: Builds,
  setState: (next: Builds) => void,
  library: Library | undefined,
) => ({
  builds: state.builds,
  selected: state.selected,
  weapons: library === undefined ? [] : [...library.weapons.values()],
  onSelect: (selected: string) => {
    setState({ ...state, selected });
  },
  onAdd: (weaponId: string) => {
    const weapon = library?.weapons.get(weaponId);
    if (weapon !== undefined) setState(addBuild(state, weapon));
  },
  onChangeWeapon: (id: string, weaponId: string) => {
    const weapon = library?.weapons.get(weaponId);
    const build = state.builds.find((each) => each.id === id);
    if (weapon === undefined || library === undefined || build === undefined) return;
    setState(withShown(state, withWeapon(build, weapon, library)));
  },
  onCopy: (id: string) => {
    setState(copyBuild(state, id));
  },
  onRename: (id: string, label: string) => {
    setState(labelBuild(state, id, label));
  },
  onRemove: (id: string) => {
    setState(removeBuild(state, id));
  },
});
