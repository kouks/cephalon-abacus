import { useLayoutEffect, useState } from 'react';

import type { NavTabProps } from '../NavTab/NavTab';
import { tabsOverIn } from '../tabFit';
import type { TabRowProps } from './TabRow';

/**
 * The ids of the tabs that don't fit the row, as one string, so the same ones again change nothing:
 * measured before the tabs paint, again with the menu of the rest among them, and as the row or a tab
 * changes size, as fonts load. jsdom has no sizes, so in tests they all fit.
 */
const useOver = ({ navRef, builds, comparisons }: TabRowProps) => {
  const [over, setOver] = useState('');
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (nav === null) return undefined;
    const measure = () => {
      setOver(tabsOverIn(nav).join(' '));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    for (const element of [nav, ...nav.querySelectorAll('[data-tab]')]) observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [navRef, builds, comparisons, over]);
  return over.split(' ');
};

/** The tabs, those that don't fit marked, and the menu that has them instead: "4 more". */
export const useTabRow = (props: TabRowProps) => {
  const { builds, comparisons } = props;
  const over = useOver(props);
  const marked = (items: readonly NavTabProps[]) =>
    items.map((item) => (over.includes(item.id) ? { ...item, isOver: true } : item));
  const listed = (items: readonly NavTabProps[], section: string) =>
    items.filter(({ id }) => over.includes(id)).map(({ id, label }) => ({ id, label, section }));
  const items = [...listed(builds, 'Builds'), ...listed(comparisons, 'Comparisons')];
  return {
    builds: marked(builds),
    comparisons: marked(comparisons),
    more: {
      text: `${String(items.length)} more`,
      items,
      onAction: (id: string) => {
        [...builds, ...comparisons].find((item) => item.id === id)?.tab.onPress();
      },
    },
  };
};
