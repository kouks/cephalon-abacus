import { type MouseEvent, useState } from 'react';

import {
  actionItems,
  buildName,
  COMPARISON_ACTIONS,
  comparisonLabel,
  type ComparisonTab,
  tabLabel,
} from '../buildTabs';
import { MOST_COMPARED } from '../compared';
import { actionOf, dialogsOf, type Open, type Tab } from '../tabDialogs';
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
      items: tab.kind === 'build' ? actionItems(props.builds.length) : COMPARISON_ACTIONS,
      onAction: act(tab, label, ticked),
    },
    handleContextMenu: (event: MouseEvent) => {
      event.preventDefault();
      setOpen(tab.id);
    },
  });
};

/** The builds' and comparisons' tabs, each one's menu of actions, and the dialogs they open. */
export const useBuildTabs = (props: BuildTabsProps) => {
  const { builds, comparisons, selected, onSelect } = props;
  const [open, setOpen] = useState<Open>();
  const menuOf = useMenus(props, actionOf(setOpen, props.onDuplicate));
  const tabOf = (id: string) => ({ isCurrent: selected === id, onPress: () => onSelect(id) });
  const buildItems = builds.map((build, index) => {
    const label = tabLabel(build, index);
    const tab = { ...build, kind: 'build' as const };
    return { id: build.id, label, tab: tabOf(build.id), ...menuOf(tab, label) };
  });
  const firstSix = builds.slice(0, MOST_COMPARED).map(({ id }) => id);
  const comparisonItems = comparisons.map((comparison: ComparisonTab, index) => {
    const label = comparisonLabel(comparison, index);
    const tab = { ...comparison, kind: 'comparison' as const };
    const menu = menuOf(tab, label, comparison.builds);
    return { id: comparison.id, label, tab: tabOf(comparison.id), ...menu };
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
