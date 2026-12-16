import { type MouseEvent, useState } from 'react';

import {
  actionItems,
  buildName,
  comparisonActions,
  comparisonLabel,
  type ComparisonTab,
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
const useMenus = (props: BuildTabsProps, act: ReturnType<typeof actionOf>) => {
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
      items: tab.kind === 'build' ? actionItems(props.builds.length, tab) : comparisonActions(tab),
      onAction: act(tab, label, ticked),
    },
    handleContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      setOpen(tab.id);
    },
  });
};

/** The tabs either side of the one at `index`. */
const neighboursOf = (list: readonly { readonly id: string }[], index: number) => ({
  left: list[index - 1]?.id,
  right: list[index + 1]?.id,
});

/** The builds' and comparisons' tabs, each one's menu of actions, and the dialogs they open. */
export const useBuildTabs = (props: BuildTabsProps) => {
  const { builds, comparisons, selected, onSelect, onMove } = props;
  const [open, setOpen] = useState<Open>();
  const menuOf = useMenus(props, actionOf(setOpen, props));
  const tabOf = (id: string) => ({ isCurrent: selected === id, onPress: () => onSelect(id) });
  const buildItems = builds.map((build, index) => {
    const label = tabLabel(build, index);
    const tab = { ...build, kind: 'build' as const, ...neighboursOf(builds, index) };
    const item = { id: build.id, kind: tab.kind, label, tab: tabOf(build.id), onMove };
    return { ...item, ...menuOf(tab, label) };
  });
  const firstSix = builds.slice(0, MOST_COMPARED).map(({ id }) => id);
  const comparisonItems = comparisons.map((comparison: ComparisonTab, index) => {
    const label = comparisonLabel(comparison, index);
    const tab = { ...comparison, kind: 'comparison' as const, ...neighboursOf(comparisons, index) };
    const menu = menuOf(tab, label, comparison.builds);
    return { id: comparison.id, kind: tab.kind, label, tab: tabOf(comparison.id), onMove, ...menu };
  });
  return {
    buildItems,
    comparisonItems,
    choices: builds.map((build, index) => ({
      id: build.id,
      label: tabLabel(build, index),
      name: buildName(build),
    })),
    handleAdd: () => {
      setOpen({ dialog: 'weapon' });
    },
    // Every build ticked as it opens, up to six.
    handleCompare:
      builds.length > 1 ? () => setOpen({ dialog: 'picks', ticked: firstSix }) : undefined,
    ...dialogsOf(open, setOpen, props),
  };
};
