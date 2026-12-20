/** A tab in the row of tabs: its id, and the width it takes there with the space after it. */
export type TabSize = { readonly id: string; readonly width: number; readonly isCurrent: boolean };

/** What the tabs share: `room` in all, of which `more`, the menu of the rest, takes its part. */
export type TabRoom = { readonly room: number; readonly more: number };

/**
 * The ids of the tabs that don't fit (ABA-616). The one on screen always shows, then the others in
 * their order, up to the first with no room left.
 */
export const tabsOver = (tabs: readonly TabSize[], { room, more }: TabRoom): readonly string[] => {
  if (tabs.reduce((sum, { width }) => sum + width, 0) <= room) return [];
  const others = tabs.filter(({ isCurrent }) => !isCurrent);
  let left = room - more - (tabs.find(({ isCurrent }) => isCurrent)?.width ?? 0);
  const firstOver = others.findIndex(({ width }) => (left -= width) < 0);
  return firstOver === -1 ? [] : others.slice(firstOver).map(({ id }) => id);
};

const widthOf = (element: Element) => element.getBoundingClientRect().width;

const sumOf = (elements: readonly Element[], gap: number) =>
  elements.reduce((sum, element) => sum + widthOf(element) + gap, 0);

/**
 * The same, measured on the page: those hidden keep their widths there. Where the row wraps, as on a
 * phone, every tab shows.
 */
export const tabsOverIn = (nav: HTMLElement): readonly string[] => {
  const { flexWrap, columnGap } = getComputedStyle(nav);
  if (flexWrap === 'wrap') return [];
  const gap = Number.parseFloat(columnGap) || 0;
  const items = [...nav.querySelectorAll<HTMLElement>('[data-tab]')];
  const space = Number.parseFloat(items[0] ? getComputedStyle(items[0]).marginInlineEnd : '') || 0;
  const more = sumOf([...nav.querySelectorAll('[data-more]')], gap);
  const shown = sumOf(
    items.filter((item) => item.dataset['over'] === undefined),
    space,
  );
  // The buttons that add, the archive's, and the rules and gaps between: all but the tabs and the menu.
  const rest = sumOf([...nav.children], gap) - gap - shown - more;
  const tabs = items.map((item) => ({
    id: item.dataset['tab'] ?? '',
    width: widthOf(item) + space,
    isCurrent: item.querySelector('[aria-current]') !== null,
  }));
  return tabsOver(tabs, { room: nav.clientWidth - rest, more });
};
