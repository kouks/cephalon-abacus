import { type MouseEvent, useRef, useState } from 'react';

import type { AlertDialogProps } from '@/ui/AlertDialog/AlertDialog';

import {
  actionItems,
  buildName,
  comparisonActions,
  comparisonLabel,
  comparisonName,
  type Place,
  shelvedOf,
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

/**
 * Where each of a kind's tabs shown is, by its neighbours among them. Those archived come after the
 * others (ABA-490) and never show (ABA-501), so a shown tab's index is its place among them.
 */
const placeOf =
  (shown: readonly Listed[], canLeave: boolean) =>
  (index: number): Place => ({ left: shown[index - 1]?.id, right: shown[index + 1]?.id, canLeave });

/** Each tab shown, a build's or a comparison's: those not archived. */
const itemsOf = (props: BuildTabsProps, menuOf: ReturnType<typeof useMenus>) => {
  const { builds, comparisons, selected, archived, onSelect, onMove } = props;
  const isShown = ({ id }: Listed) => !archived.includes(id);
  const itemOf = (tab: Tab, label: string, ticked?: readonly string[]) => ({
    id: tab.id,
    kind: tab.kind,
    label,
    tab: { isCurrent: selected === tab.id, onPress: () => onSelect(tab.id) },
    onMove,
    ...menuOf(tab, label, ticked),
  });
  const shownBuilds = builds.filter(isShown);
  const shownComparisons = comparisons.filter(isShown);
  const buildPlace = placeOf(shownBuilds, shownBuilds.length > 1);
  const comparisonPlace = placeOf(shownComparisons, true);
  return {
    buildItems: shownBuilds.map((build, index) =>
      itemOf({ ...build, kind: 'build', ...buildPlace(index) }, tabLabel(build, index)),
    ),
    comparisonItems: shownComparisons.map((each, index) => {
      const tab = { ...each, kind: 'comparison' as const, ...comparisonPlace(index) };
      return itemOf(tab, comparisonLabel(each, index), each.builds);
    }),
  };
};

/** The question a build's or comparison's deletion asks, as its tab's menu asks it. */
const removalOf = ({ builds, comparisons }: BuildTabsProps, id: string): Open => {
  const build = builds.find((each) => each.id === id);
  if (build !== undefined) return { dialog: 'remove', id, label: buildName(build), kind: 'build' };
  const comparison = comparisons.find((each) => each.id === id) ?? {};
  return { dialog: 'remove', id, label: comparisonName(comparison), kind: 'comparison' };
};

/**
 * Where focus goes as the archive or a deletion's question closes: back where it was, or where that
 * went with what was done, the archived name in the place of the one gone, else the tab on screen.
 */
const useFocusBack = () => {
  const ref = useRef<HTMLElement>(null);
  const place = useRef(0);
  const restoreFocus: NonNullable<AlertDialogProps['restoreFocus']> = ({ defaultTarget }) => {
    const names = document.querySelectorAll<HTMLElement>('[data-name]');
    const name = names[Math.min(place.current, names.length - 1)];
    return (
      defaultTarget ?? name ?? ref.current?.querySelector<HTMLElement>('[aria-current]') ?? null
    );
  };
  return { ref, place, restoreFocus };
};

/** The tabs shown, each one's menu of actions, the dialogs they open, and what is archived. */
export const useBuildTabs = (props: BuildTabsProps) => {
  const { builds, archived } = props;
  const [open, setOpen] = useState<Open>();
  const menuOf = useMenus(actionOf(setOpen, props));
  const isArchived = ({ id }: Listed) => archived.includes(id);
  const shelved = shelvedOf(props);
  const isShelving = shelved.builds.length + shelved.comparisons.length > 0;
  const back = useFocusBack();
  // Every build shown ticked as a comparison opens, up to six.
  const ticked = builds.filter((build) => !isArchived(build)).slice(0, MOST_COMPARED);
  return {
    ...itemsOf(props, menuOf),
    choices: builds.map((build, index) => ({
      id: build.id,
      label: tabLabel(build, index),
      name: buildName(build),
    })),
    shelved,
    isShelving,
    ref: back.ref,
    restoreFocus: back.restoreFocus,
    handleDelete: (id: string) => {
      back.place.current = [...shelved.builds, ...shelved.comparisons].findIndex(
        (each) => each.id === id,
      );
      setOpen(removalOf(props, id));
    },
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
