import type { ModuleInstance, Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import { type Layout, modulesOf } from '@/mods/layout';
import { DISTANCE } from '@/target/distance';

import { archivedOf, ordered } from './archive';
import type { BuildTab } from './buildTabs';
import type { Comparison } from './compared';
import { leavingAll } from './comparisons';
import type { SlotPolarities } from './modSlots';
import { type Target, targetOf, withTarget } from './targets';
import { type WarframeLayout, warframeModulesOf } from './warframe';

/** A build on its tab, its mods by slot, which write its modules, and its slots' Forma. */
export type Build = BuildTab & {
  readonly build: Scenario['build'];
  readonly slots: Layout;
  readonly polarities?: SlotPolarities;
  /** The share of its melee hits that land on the head: 15% where it doesn't say (ABA-661). */
  readonly headshots?: number;
  /** Its Warframe's aura and arcanes, whose modules follow the weapon's. */
  readonly warframe?: WarframeLayout;
  /** The pieces of sets its Warframe wears, whose modules follow the aura and arcanes (ABA-531). */
  readonly pieces?: readonly ModuleInstance[];
  /** The buffs and debuffs in its fight, whose modules follow the Warframe's. */
  readonly buffs?: readonly ModuleInstance[];
  /** What it fights, where it has its own: the shared target where it hasn't (ABA-585). */
  readonly target?: Target;
};

/** The screen's state: the builds, their comparisons, the one on screen, and what they share. */
export type Builds = {
  readonly builds: readonly Build[];
  /** A build's id, or a comparison's. */
  readonly selected: string;
  /** The next id: a build's, or a comparison's after a "c". */
  readonly nextId: number;
  /** The run settings, and the target of a tab without its own (ABA-585). */
  readonly shared: Omit<Scenario, 'build'>;
  /** Each its own tab, after the builds' (ABA-486). */
  readonly comparisons?: readonly Comparison[];
  readonly archived?: readonly string[];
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

/** What the screen starts with: a bare Felarx against Clem without armor, in Monte Carlo. */
export const DEFAULT_BUILDS: Builds = {
  builds: [FELARX],
  selected: FELARX.id,
  nextId: 2,
  shared: {
    enemy: { id: 'clem-armorless', level: 9999, steelPath: true, modifiers: [] },
    aim: { head: 0, body: 1, missBy: 0 },
    distance: DISTANCE,
    duration: 20,
    mode: 'montecarlo',
  },
};

/** The build on screen, or the first while a comparison is. */
export const shownBuild = ({ builds, selected }: Builds): Build =>
  builds.find(({ id }) => id === selected) ?? builds[0] ?? FELARX;

const withBuild = (state: Builds, build: Omit<Build, 'id'>): Builds => {
  const id = String(state.nextId);
  const builds = ordered([...state.builds, { ...build, id }], archivedOf(state));
  return { ...state, builds, selected: id, nextId: state.nextId + 1 };
};

/** What the screen starts with on a weapon picked first: a bare build of it, after those kept. */
export const buildsOn = (weapon: Pick<Weapon, 'id' | 'name'>, kept?: Builds): Builds =>
  withBuild(kept ?? { ...DEFAULT_BUILDS, builds: [], nextId: 1 }, bareOn(weapon));

/** A new, bare build of the weapon, on screen. */
export const addBuild = (state: Builds, weapon: Weapon): Builds => withBuild(state, bareOn(weapon));

/** The same build again, after the others, on screen: the menu's Duplicate. */
export const duplicateBuild = (state: Builds, id: string): Builds => {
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

/** Without a build, the first on screen if it was, and in no comparison. The last one stays. */
export const removeBuild = (state: Builds, id: string): Builds => {
  const builds = state.builds.filter((build) => build.id !== id);
  if (builds.length === 0) return state;
  const selected = state.selected === id ? (builds[0]?.id ?? id) : state.selected;
  return leavingAll(state, { ...state, builds, selected }, id);
};

/** The build with its mods in these slots, its modules in slot order, its Warframe's, its buffs. */
export const withSlots = (build: Build, slots: Layout): Build => ({
  ...build,
  slots,
  build: {
    ...build.build,
    modules: [
      ...modulesOf(slots),
      ...warframeModulesOf(build.warframe ?? {}),
      ...(build.pieces ?? []),
      ...(build.buffs ?? []),
    ],
  },
});

/** The build with its Warframe's aura and arcanes, after the weapon's modules. */
export const withWarframe = (build: Build, warframe: WarframeLayout): Build =>
  withSlots({ ...build, warframe }, build.slots);

/** The build with its Warframe wearing these pieces of sets, after its aura and arcanes. */
export const withPieces = (build: Build, pieces: readonly ModuleInstance[]): Build =>
  withSlots({ ...build, pieces }, build.slots);

/** The build with these buffs and debuffs in its fight, after its other modules. */
export const withBuffs = (build: Build, buffs: readonly ModuleInstance[]): Build =>
  withSlots({ ...build, buffs }, build.slots);

/** The state with the build on screen changed. */
export const withShown = (state: Builds, next: Build): Builds => ({
  ...state,
  builds: state.builds.map((build) => (build.id === next.id ? next : build)),
});

/** The state with a scenario's build, the build on screen's, and its settings: the target's aside. */
export const withCombat = (state: Builds, { build, ...settings }: Scenario): Builds => {
  const shared = withTarget(settings, targetOf(state.shared));
  return withShown({ ...state, shared }, { ...shownBuild(state), build });
};
