import type { BuildTabsProps } from './BuildTabs/BuildTabs';

export type Kind = 'build' | 'comparison';

/** The dialog a tab or the add buttons opened: for a new build or comparison where it has no id. */
export type Open =
  | { readonly dialog: 'weapon'; readonly id?: string }
  | { readonly dialog: 'picks'; readonly id?: string; readonly ticked: readonly string[] }
  | { readonly dialog: 'rename'; readonly id: string; readonly name: string; readonly kind: Kind }
  | { readonly dialog: 'remove'; readonly id: string; readonly label: string; readonly kind: Kind };

export type Set = (open: Open | undefined) => void;

type Handlers = Pick<
  BuildTabsProps,
  | 'builds'
  | 'comparisons'
  | 'archived'
  | 'onAdd'
  | 'onChangeWeapon'
  | 'onCompare'
  | 'onChangeCompared'
  | 'onRename'
  | 'onRemove'
>;

/** How many of a kind's tabs show: a new one comes after them, before those archived. */
const shownOf = (list: readonly { readonly id: string }[], { archived }: Handlers) =>
  list.filter(({ id }) => !archived.includes(id)).length;

const openOf = (isOpen: boolean, set: Set) => ({
  isOpen,
  onOpenChange: (open: boolean) => {
    if (!open) set(undefined);
  },
});

/** The weapon dialog: a weapon picked adds a build after the others (ABA-488), or moves a build. */
const weaponOf = (open: Open | undefined, set: Set, handlers: Handlers) => {
  const id = open?.dialog === 'weapon' ? open.id : undefined;
  const added = { title: 'Add build', place: shownOf(handlers.builds, handlers) };
  return {
    ...openOf(open?.dialog === 'weapon', set),
    ...(id === undefined ? added : { title: 'Change weapon' }),
    onPick: (weaponId: string, name: string) => {
      if (id === undefined) handlers.onAdd(weaponId, name);
      else handlers.onChangeWeapon(id, weaponId);
      set(undefined);
    },
  };
};

/** The builds dialog: a comparison of the builds picked, after the others, or one's builds. */
const picksOf = (open: Open | undefined, set: Set, handlers: Handlers) => {
  const picks = open?.dialog === 'picks' ? open : undefined;
  const id = picks?.id;
  const added = {
    title: 'Add comparison',
    confirmLabel: 'Compare',
    place: shownOf(handlers.comparisons, handlers),
  };
  return {
    ...openOf(picks !== undefined, set),
    ...(id === undefined ? added : { title: 'Change builds', confirmLabel: 'Save' }),
    ticked: picks?.ticked ?? [],
    onConfirm: (ids: readonly string[], name: string) => {
      if (id === undefined) handlers.onCompare(ids, name);
      else handlers.onChangeCompared(id, ids);
      set(undefined);
    },
  };
};

const RENAME = {
  build: {
    title: 'Rename build',
    description: "After the weapon's name on its tab. Left empty, the tab names the weapon alone.",
  },
  comparison: {
    title: 'Rename comparison',
    description: 'After "Compare" on its tab. Left empty, the tab says Compare alone.',
  },
};

/** The label dialog: the label after the weapon's name, or after "Compare"; empty clears it. */
const renameOf = (open: Open | undefined, set: Set, { onRename }: Handlers) => {
  const renaming = open?.dialog === 'rename' ? open : undefined;
  return {
    ...openOf(renaming !== undefined, set),
    ...RENAME[renaming?.kind ?? 'build'],
    field: {
      value: renaming?.name ?? '',
      onChange: (name: string) => {
        if (renaming !== undefined) set({ ...renaming, name });
      },
    },
    confirm: {
      onPress: () => {
        if (renaming !== undefined) onRename(renaming.id, renaming.name);
        set(undefined);
      },
    },
  };
};

const REMOVE = {
  build: { title: 'Remove build', goes: 'and its mods and conditions go' },
  comparison: { title: 'Remove comparison', goes: 'goes. Its builds stay' },
};

/** The remove alert: a build goes with its mods, a comparison alone. */
const removeOf = (open: Open | undefined, set: Set, { onRemove }: Handlers) => {
  const removing = open?.dialog === 'remove' ? open : undefined;
  const { title, goes } = REMOVE[removing?.kind ?? 'build'];
  return {
    ...openOf(removing !== undefined, set),
    title,
    confirmLabel: title,
    text: `${removing?.label ?? ''} ${goes}. This can't be undone.`,
    onConfirm: () => {
      if (removing !== undefined) onRemove(removing.id);
      set(undefined);
    },
  };
};

/** Every dialog the tabs open, each open where it is the one open. */
export const dialogsOf = (open: Open | undefined, set: Set, handlers: Handlers) => ({
  weapon: weaponOf(open, set, handlers),
  picks: picksOf(open, set, handlers),
  rename: renameOf(open, set, handlers),
  remove: removeOf(open, set, handlers),
});
