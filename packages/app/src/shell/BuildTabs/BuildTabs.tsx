import type { Weapon } from '@abacus/data/schema/weapon';

import { ComparisonDialog } from '@/compare/ComparisonDialog/ComparisonDialog';
import { AlertDialog } from '@/ui/AlertDialog/AlertDialog';
import { Button } from '@/ui/Button/Button';
import { Dialog } from '@/ui/Dialog/Dialog';
import { TextField } from '@/ui/TextField/TextField';
import { WeaponDialog } from '@/weapons/WeaponDialog/WeaponDialog';

import { Archive } from '../Archive/Archive';
import type { BuildTab, ComparisonTab } from '../buildTabs';
import { TabRow } from '../TabRow/TabRow';
import { useBuildTabs } from './BuildTabs.hooks';

export type BuildTabsProps = {
  readonly builds: readonly BuildTab[];
  /** The comparisons, each a tab after the builds' (ABA-486). */
  readonly comparisons: readonly ComparisonTab[];
  /** A build's id, or a comparison's. */
  readonly selected: string;
  /** The ids of the builds and comparisons archived, whose tabs never show (ABA-501). */
  readonly archived: readonly string[];
  /** On screen: an archived one restored first, from the archive (ABA-501). */
  readonly onSelect: (id: string) => void;
  /** What a new build can be for: the library's weapons and the user's own. */
  readonly weapons: readonly Weapon[];
  /** A new build, bare, of the weapon picked, labelled as typed (ABA-488); an empty label is none. */
  readonly onAdd: (weaponId: string, label: string) => void;
  /** A new comparison of the builds picked, labelled as typed or filled in. */
  readonly onCompare: (ids: readonly string[], label: string) => void;
  /** The build of this id, moved to the weapon picked: the mods that fit stay. */
  readonly onChangeWeapon: (id: string, weaponId: string) => void;
  /** The comparison of this id, comparing the builds picked now. */
  readonly onChangeCompared: (id: string, ids: readonly string[]) => void;
  /** These take a build's id or a comparison's. */
  readonly onDuplicate: (id: string) => void;
  /** The tab of `id` moved to the place of `to`'s, another of its kind (ABA-489). */
  readonly onMove: (id: string, to: string) => void;
  /** A label after the build's weapon or the comparison's "Compare"; an empty one clears it. */
  readonly onRename: (id: string, label: string) => void;
  readonly onRemove: (id: string) => void;
  /** Out of the tabs, into the archive (ABA-490), or back. */
  readonly onArchive: (id: string) => void;
  readonly onRestore: (id: string) => void;
};

type Tabs = ReturnType<typeof useBuildTabs>;

/** The dialogs the tabs open: a build's weapon, a comparison's builds, a label, a removal. */
const Dialogs = ({
  tabs,
  weapons,
}: {
  readonly tabs: Tabs;
  readonly weapons: readonly Weapon[];
}) => (
  <>
    <WeaponDialog weapons={weapons} {...tabs.weapon} />
    <ComparisonDialog builds={tabs.choices} {...tabs.picks} />
    <Dialog
      title={tabs.rename.title}
      isOpen={tabs.rename.isOpen}
      onOpenChange={tabs.rename.onOpenChange}
      actions={<Button {...tabs.rename.confirm}>Rename</Button>}
    >
      <TextField label="Label" description={tabs.rename.description} {...tabs.rename.field} />
    </Dialog>
    <AlertDialog
      title={tabs.remove.title}
      confirmLabel={tabs.remove.confirmLabel}
      isDestructive
      isOpen={tabs.remove.isOpen}
      onOpenChange={tabs.remove.onOpenChange}
      onConfirm={tabs.remove.onConfirm}
      restoreFocus={tabs.restoreFocus}
    >
      {tabs.remove.text}
    </AlertDialog>
  </>
);

/**
 * The builds, each named by its weapon and label, and the comparisons, on one row (TabRow), with the
 * button that adds a build of the weapon picked and, with two builds, the one that adds a comparison
 * of those picked. Each tab has its actions behind its chevron or a right-click. Deleting asks first,
 * from the menu or the archive.
 */
export const BuildTabs = (props: BuildTabsProps) => {
  const tabs = useBuildTabs(props);
  return (
    <>
      <TabRow
        navRef={tabs.ref}
        builds={tabs.buildItems}
        comparisons={tabs.comparisonItems}
        onAdd={tabs.handleAdd}
        onCompare={tabs.handleCompare}
      >
        {tabs.isShelving && (
          <Archive
            {...tabs.shelved}
            onOpen={props.onSelect}
            onRestore={props.onRestore}
            onDelete={tabs.handleDelete}
            restoreFocus={tabs.restoreFocus}
          />
        )}
      </TabRow>
      <Dialogs tabs={tabs} weapons={props.weapons} />
    </>
  );
};
