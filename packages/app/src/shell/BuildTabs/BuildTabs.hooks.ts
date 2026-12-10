import { useState } from 'react';

import { actionItems, type BuildTab, COMPARE, tabLabel } from '../buildTabs';
import type { BuildTabsProps } from './BuildTabs';

type Renaming = { readonly id: string; readonly name: string };

/** The add dialog: a weapon picked adds its build, and closes it. */
const useAdd = ({ onAdd }: BuildTabsProps) => {
  const [isOpen, setOpen] = useState(false);
  return {
    open: () => {
      setOpen(true);
    },
    dialog: { isOpen, onOpenChange: setOpen },
    handleWeapon: (weaponId: string) => {
      onAdd(weaponId);
      setOpen(false);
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

/** The tabs, each build's menu of actions, and the add, label and remove dialogs they open. */
export const useBuildTabs = (props: BuildTabsProps) => {
  const { builds, selected, onSelect, onCopy } = props;
  const add = useAdd(props);
  const rename = useRename(props);
  const remove = useRemove(props);
  const actionsOf = (build: BuildTab, label: string) => ({
    trigger: {
      icon: 'chevronDown' as const,
      label: `Actions for ${label}`,
      variant: 'ghost' as const,
    },
    items: actionItems(builds.length),
    onAction: (action: string) => {
      if (action === 'rename') rename.start({ id: build.id, name: build.label ?? '' });
      if (action === 'copy') onCopy(build.id);
      if (action === 'remove') remove.start({ id: build.id, label });
    },
  });
  const tabOf = (id: string) => ({ isCurrent: selected === id, onPress: () => onSelect(id) });
  const compare = { id: COMPARE, label: `Compare ${String(builds.length)}`, tab: tabOf(COMPARE) };
  return {
    items: [
      ...builds.map((build, index) => {
        const label = tabLabel(build, index);
        return { id: build.id, label, tab: tabOf(build.id), actions: actionsOf(build, label) };
      }),
      ...(builds.length > 1 ? [{ ...compare, actions: undefined }] : []),
    ],
    add,
    rename: { dialog: rename.dialog, field: rename.field, confirm: rename.confirm },
    remove: remove.dialog,
  };
};
