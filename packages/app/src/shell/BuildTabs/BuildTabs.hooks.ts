import { type MouseEvent, useState } from 'react';

import {
  actionItems,
  buildName,
  comparisonActions,
  comparisonLabel,
  comparisonName,
  type Place,
  tabLabel,
} from '../buildTabs';
import { MOST_COMPARED } from '../compared';
import { actionOf, type Tab } from '../tabActions';
import { dialogsOf, type Open } from '../tabDialogs';
import type { BuildTabsProps } from './BuildTabs';

/**
 * Each tab's menu of actions, open by its chevron or a right-click on its tab (ABA-477), which
 * Shift+F10 and the Menu key fire on a focused tab too.
 */
const useMenus = (act: ReturnType<typeof actionOf>) => {
  const [open, setOpen] = useState<string>();
  return (tab: Tab, label: string, ticked: readonly string[] = []) => ({
    actions: {
      isOpen: open === tab.id,
      onOpenChange: (isOpen: boolean) => {
        setOpen(isOpen ? tab.id : undefined);
      },
      trigger: {
        icon: 'chevronDown' as const,
        label: `Actions for ${label}`,
        variant: 'ghost' as const,
      },
      items: tab.kind === 'build' ? actionItems(tab) : comparisonActions(tab),
      onAction: act(tab, label, ticked),
    },
    handleContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      setOpen(tab.id);
    },
  });
};

type Listed = { readonly id: string };

/** Where each of a kind's tabs is: archived (ABA-490), or among those shown, by its neighbours. */
const placeOf = (list: readonly Listed[], archived: readonly string[], canLeave: boolean) => {
  // Those archived come after the others, so a shown tab's place is its place among them.
  const shown = list.filter(({ id }) => !archived.includes(id));
  return (id: string, index: number): Place =>
    archived.includes(id)
      ? { left: undefined, right: undefined, isArchived: true, canLeave }
      : { left: shown[index - 1]?.id, right: shown[index + 1]?.id, isArchived: false, canLeave };
};

/** Each tab shown, a build's or a comparison's: those not archived, and the one on screen. */
const itemsOf = (props: BuildTabsProps, menuOf: ReturnType<typeof useMenus>) => {
  const { builds, comparisons, selected, archived, onSelect, onMove } = props;
  const isShown = ({ id }: Listed) => !archived.includes(id) || id === selected;
  const itemOf = (tab: Tab, label: string, ticked?: readonly string[]) => ({
    id: tab.id,
    kind: tab.kind,
    label,
    isArchived: tab.isArchived,
    tab: { isCurrent: selected === tab.id, onPress: () => onSelect(tab.id) },
    onMove,
    ...menuOf(tab, label, ticked),
  });
  const buildPlace = placeOf(
    builds,
    archived,
    builds.filter((build) => !archived.includes(build.id)).length > 1,
  );
  const comparisonPlace = placeOf(comparisons, archived, true);
  return {
    buildItems: builds
      .map((build, index) =>
        itemOf({ ...build, kind: 'build', ...buildPlace(build.id, index) }, tabLabel(build, index)),
      )
      .filter(isShown),
    comparisonItems: comparisons
      .map((each, index) => {
        const tab = { ...each, kind: 'comparison' as const, ...comparisonPlace(each.id, index) };
        return itemOf(tab, comparisonLabel(each, index), each.builds);
      })
      .filter(isShown),
  };
};

/** The tabs shown, each one's menu of actions, the dialogs they open, and what is archived. */
export const useBuildTabs = (props: BuildTabsProps) => {
  const { builds, comparisons, archived } = props;
  const [open, setOpen] = useState<Open>();
  const menuOf = useMenus(actionOf(setOpen, props));
  const isArchived = ({ id }: Listed) => archived.includes(id);
  // Every build shown ticked as a comparison opens, up to six.
  const ticked = builds.filter((build) => !isArchived(build)).slice(0, MOST_COMPARED);
  return {
    ...itemsOf(props, menuOf),
    choices: builds.map((build, index) => ({
      id: build.id,
      label: tabLabel(build, index),
      name: buildName(build),
    })),
    shelved: [
      ...builds.filter(isArchived).map((build) => ({ id: build.id, name: buildName(build) })),
      ...comparisons
        .filter(isArchived)
        .map((each) => ({ id: each.id, name: comparisonName(each) })),
    ],
    handleAdd: () => {
      setOpen({ dialog: 'weapon' });
    },
    handleCompare:
      builds.length > 1
        ? () => setOpen({ dialog: 'picks', ticked: ticked.map(({ id }) => id) })
        : undefined,
    ...dialogsOf(open, setOpen, props),
  };
};
