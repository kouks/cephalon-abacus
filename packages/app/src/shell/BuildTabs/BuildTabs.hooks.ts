import { type MouseEvent, useState } from 'react';

import { actionItems, type BuildTab, COMPARE, tabLabel } from '../buildTabs';
import type { BuildTabsProps } from './BuildTabs';

type Renaming = { readonly id: string; readonly name: string };

/** For a new build, or the build of this id. */
type Picking = { readonly id?: string };

/** The weapon dialog: a weapon picked adds a build of it, or moves a build to it, and closes it. */
const useWeapon = ({ onAdd, onChangeWeapon }: BuildTabsProps) => {
  const [picking, setPicking] = useState<Picking>();
  return {
    start: setPicking,
    open: () => {
      setPicking({});
    },
    title: picking?.id === undefined ? 'Add build' : 'Change weapon',
    dialog: {
      isOpen: picking !== undefined,
      onOpenChange: (isOpen: boolean) => {
        if (!isOpen) setPicking(undefined);
      },
    },
    handleWeapon: (weaponId: string) => {
      if (picking?.id === undefined) onAdd(weaponId);
      else onChangeWeapon(picking.id, weaponId);
      setPicking(undefined);
    },
  };
};

/** The label dialog: the label after the weapon's name, which an empty one clears. */
const useRename = ({ onRename }: BuildTabsProps) => {
  const [renaming, setRenaming] = useState<Renaming>();
  const handleRename = () => {
    if (renaming === undefined) return;
    onRename(renaming.id, renaming.name);
    setRenaming(undefined);
  };
  return {
    start: setRenaming,
    dialog: {
      isOpen: renaming !== undefined,
      onOpenChange: (isOpen: boolean) => {
        if (!isOpen) setRenaming(undefined);
      },
    },
    field: {
      value: renaming?.name ?? '',
      onChange: (next: string) => {
        if (renaming !== undefined) setRenaming({ ...renaming, name: next });
      },
    },
    confirm: { onPress: handleRename },
  };
};

const useRemove = ({ onRemove }: BuildTabsProps) => {
  const [removing, setRemoving] = useState<{ readonly id: string; readonly label: string }>();
  return {
    start: setRemoving,
    dialog: {
      isOpen: removing !== undefined,
      onOpenChange: (isOpen: boolean) => {
        if (!isOpen) setRemoving(undefined);
      },
      onConfirm: () => {
        if (removing !== undefined) onRemove(removing.id);
        setRemoving(undefined);
      },
      text: `${removing?.label ?? ''} and its mods and conditions go. This can't be undone.`,
    },
  };
};

type Starts = {
  readonly add: ReturnType<typeof useWeapon>;
  readonly rename: ReturnType<typeof useRename>;
  readonly remove: ReturnType<typeof useRemove>;
};

/**
 * Each build's menu of actions, open by its chevron or a right-click on its tab (ABA-477), which
 * Shift+F10 and the Menu key fire on a focused tab too.
 */
const useMenus = ({ builds, onDuplicate }: BuildTabsProps, { add, rename, remove }: Starts) => {
  const [open, setOpen] = useState<string>();
  return (build: BuildTab, label: string) => ({
    actions: {
      isOpen: open === build.id,
      onOpenChange: (isOpen: boolean) => {
        setOpen(isOpen ? build.id : undefined);
      },
      trigger: {
        icon: 'chevronDown' as const,
        label: `Actions for ${label}`,
        variant: 'ghost' as const,
      },
      items: actionItems(builds.length),
      onAction: (action: string) => {
        if (action === 'rename') rename.start({ id: build.id, name: build.label ?? '' });
        if (action === 'weapon') add.start({ id: build.id });
        if (action === 'duplicate') onDuplicate(build.id);
        if (action === 'remove') remove.start({ id: build.id, label });
      },
    },
    handleContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      setOpen(build.id);
    },
  });
};

/** The tabs, each build's menu of actions, and the weapon, label and remove dialogs they open. */
export const useBuildTabs = (props: BuildTabsProps) => {
  const { builds, selected, compared, onSelect } = props;
  const add = useWeapon(props);
  const rename = useRename(props);
  const remove = useRemove(props);
  const menuOf = useMenus(props, { add, rename, remove });
  const tabOf = (id: string) => ({ isCurrent: selected === id, onPress: () => onSelect(id) });
  const compare = { id: COMPARE, label: `Compare ${String(compared)}`, tab: tabOf(COMPARE) };
  return {
    items: [
      ...builds.map((build, index) => {
        const label = tabLabel(build, index);
        return { id: build.id, label, tab: tabOf(build.id), ...menuOf(build, label) };
      }),
      ...(builds.length > 1
        ? [{ ...compare, actions: undefined, handleContextMenu: undefined }]
        : []),
    ],
    add: { open: add.open, title: add.title, dialog: add.dialog, handleWeapon: add.handleWeapon },
    rename: { dialog: rename.dialog, field: rename.field, confirm: rename.confirm },
    remove: remove.dialog,
  };
};
