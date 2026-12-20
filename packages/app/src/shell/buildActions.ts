import type { Library } from '@abacus/data/load/library';

import { withPlayerDefaults } from '@/conditions/playerDefaults';
import type { Engine } from '@/engine/connectEngine';

import {
  addBuild,
  type Build,
  type Builds,
  duplicateBuild,
  labelBuild,
  removeBuild,
  shownBuild,
} from './builds';
import { withWeapon } from './withWeapon';
import { tabLabel } from './buildTabs';
import { comparedOf } from './compared';
import {
  addComparison,
  comparingIn,
  comparisonsOf,
  duplicateComparison,
  isComparison,
  labelComparison,
  removeComparison,
  withComparedBuilds,
} from './comparisons';
import { archivedOf, archiveTab, openTab, restoreTab } from './archive';
import { sharedWritesOf, withChanged, withTargetOf } from './sharedWrites';
import { shareBuilds } from './sharing';
import { moveTab } from './tabOrder';

/** What the tab of the build on screen says: "A · Felarx". */
export const shownName = (state: Builds) => {
  const shown = shownBuild(state);
  return tabLabel(shown, Math.max(state.builds.indexOf(shown), 0));
};

/** The comparisons as their tabs name them, each with the builds it compares. */
const comparisonTabsOf = (state: Builds) =>
  comparisonsOf(state).map((comparison) => ({
    id: comparison.id,
    ...(comparison.label !== undefined && { label: comparison.label }),
    builds: comparedOf(comparingIn(state, comparison)).map(({ build }) => build.id),
  }));

/** The tab just added and on screen, labelled where a label was typed (ABA-488). */
const named = (state: Builds, label: string, labelOf: typeof labelBuild) =>
  label.trim() === '' ? state : labelOf(state, state.selected, label);

/** The actions a build's tab and a comparison's share, by the kind of tab the id is. */
const eitherKindOf = (state: Builds, setState: (next: Builds) => void) => ({
  onArchive: (id: string) => {
    setState(archiveTab(state, id));
  },
  onRestore: (id: string) => {
    setState(restoreTab(state, id));
  },
  onMove: (id: string, to: string) => {
    setState(moveTab(state, id, to));
  },
  onDuplicate: (id: string) => {
    setState(isComparison(state, id) ? duplicateComparison(state, id) : duplicateBuild(state, id));
  },
  onRename: (id: string, label: string) => {
    setState(
      isComparison(state, id) ? labelComparison(state, id, label) : labelBuild(state, id, label),
    );
  },
  onRemove: (id: string) => {
    setState(isComparison(state, id) ? removeComparison(state, id) : removeBuild(state, id));
  },
});

/** The tabs' props: the builds and comparisons, the one on screen, and each action on them. */
export const tabsOf = (
  state: Builds,
  setState: (next: Builds) => void,
  library: Library | undefined,
) => ({
  builds: state.builds,
  comparisons: comparisonTabsOf(state),
  archived: archivedOf(state),
  selected: state.selected,
  weapons: library === undefined ? [] : [...library.weapons.values()],
  onSelect: (id: string) => {
    setState(openTab(state, id));
  },
  onAdd: (weaponId: string, label: string) => {
    const weapon = library?.weapons.get(weaponId);
    if (weapon === undefined) return;
    setState(named(withTargetOf(state, addBuild(state, weapon), library), label, labelBuild));
  },
  onChangeWeapon: (id: string, weaponId: string) => {
    const weapon = library?.weapons.get(weaponId);
    const build = state.builds.find((each) => each.id === id);
    if (weapon === undefined || library === undefined || build === undefined) return;
    setState(withChanged(state, withWeapon(build, weapon, library), library));
  },
  onCompare: (ids: readonly string[], label: string) => {
    const added = withTargetOf(state, addComparison(state, ids), library);
    setState(named(added, label, labelComparison));
  },
  onChangeCompared: (id: string, ids: readonly string[]) => {
    setState(withComparedBuilds(state, id, ids));
  },
  ...eitherKindOf(state, setState),
});

/** What the screen changes: what the builds share, the build shown, and Share. */
export const screenActionsOf = (
  state: Builds,
  setState: (next: Builds) => void,
  { engine, library }: { readonly engine: Engine; readonly library: Library | undefined },
) => ({
  ...sharedWritesOf(state, setState, library?.weapons.get(shownBuild(state).build.weaponId)),
  handleBuild: (next: Build) => {
    const build = withPlayerDefaults(next.build, library);
    setState(withChanged(state, { ...next, build }, library));
  },
  handleShare: () => void shareBuilds(state, { engine }),
});
