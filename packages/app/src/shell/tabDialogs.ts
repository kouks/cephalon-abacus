import type { BuildTabsProps } from './BuildTabs/BuildTabs';

type Kind = 'build' | 'comparison';

/** The dialog a tab or the add buttons opened: for a new build or comparison where it has no id. */
export type Open =
  | { readonly dialog: 'weapon'; readonly id?: string; readonly name?: string }
  | { readonly dialog: 'picks'; readonly id?: string; readonly ticked: readonly string[] }
  | { readonly dialog: 'rename'; readonly id: string; readonly name: string; readonly kind: Kind }
  | { readonly dialog: 'remove'; readonly id: string; readonly label: string; readonly kind: Kind };

type Set = (open: Open | undefined) => void;

type Handlers = Pick<
  BuildTabsProps,
  'onAdd' | 'onChangeWeapon' | 'onCompare' | 'onChangeCompared' | 'onRename' | 'onRemove'
>;

const openOf = (isOpen: boolean, set: Set) => ({
  isOpen,
  onOpenChange: (open: boolean) => {
    if (!open) set(undefined);
  },
});

/**
 * The weapon dialog: a weapon picked adds a build of it, named as typed (ABA-488), or moves a build
 * to it, which Rename names.
 */
const weaponOf = (open: Open | undefined, set: Set, { onAdd, onChangeWeapon }: Handlers) => {
  const weapon = open?.dialog === 'weapon' ? open : undefined;
  const id = weapon?.id;
  return {
    ...openOf(weapon !== undefined, set),
    title: id === undefined ? 'Add build' : 'Change weapon',
    name:
      weapon === undefined || id !== undefined
        ? undefined
        : { value: weapon.name ?? '', onChange: (name: string) => set({ ...weapon, name }) },
    handleWeapon: (weaponId: string) => {
      if (id === undefined) onAdd(weaponId, weapon?.name ?? '');
      else onChangeWeapon(id, weaponId);
      set(undefined);
    },
  };
};

/** The builds dialog: a new comparison of the builds picked, or a comparison's builds changed. */
const picksOf = (open: Open | undefined, set: Set, { onCompare, onChangeCompared }: Handlers) => {
  const picks = open?.dialog === 'picks' ? open : undefined;
  const id = picks?.id;
  return {
    ...openOf(picks !== undefined, set),
    title: id === undefined ? 'Add comparison' : 'Change builds',
    confirmLabel: id === undefined ? 'Compare' : 'Save',
    hasName: id === undefined,
    ticked: picks?.ticked ?? [],
    onConfirm: (ids: readonly string[], name: string) => {
      if (id === undefined) onCompare(ids, name);
      else onChangeCompared(id, ids);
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

/** A tab, a build's or a comparison's, with the label it has. */
export type Tab = { readonly id: string; readonly label?: string; readonly kind: Kind };

/** What a tab's menu item does: the dialog it opens, or the copy it makes. */
export const actionOf =
  (set: Set, onDuplicate: (id: string) => void) =>
  (tab: Tab, label: string, ticked: readonly string[]) =>
  (action: string) => {
    const { id, kind } = tab;
    if (action === 'duplicate') {
      onDuplicate(id);
      return;
    }
    const opens: Readonly<Record<string, Open>> = {
      rename: { dialog: 'rename', id, name: tab.label ?? '', kind },
      weapon: { dialog: 'weapon', id },
      builds: { dialog: 'picks', id, ticked },
      remove: { dialog: 'remove', id, label, kind },
    };
    set(opens[action]);
  };
