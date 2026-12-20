import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import type { NavTabProps } from '../NavTab/NavTab';
import { TabRow } from './TabRow';

/** jsdom has no layout: each tab 100 wide, the rest of the row nothing, in a nav as wide as given. */
const layOut = (room: number) => {
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(room);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const tabs = this.matches('[data-tab]')
      ? 1
      : this.querySelectorAll('[data-tab]:not([data-over])').length;
    return new DOMRect(0, 0, 100 * tabs, 40);
  });
};

afterEach(() => {
  vi.restoreAllMocks();
});

const tabOf = (id: string, kind: NavTabProps['kind']): NavTabProps => ({
  id,
  kind,
  label: `Tab ${id}`,
  tab: { isCurrent: id === 'd', onPress: vi.fn() },
  actions: {
    trigger: { icon: 'chevronDown', label: `Actions for ${id}`, variant: 'ghost' },
    items: [],
    onAction: vi.fn(),
  },
  handleContextMenu: vi.fn(),
  onMove: vi.fn(),
});

const renderRow = () => {
  const builds = ['a', 'b', 'c'].map((id) => tabOf(id, 'build'));
  const comparisons = ['d', 'e'].map((id) => tabOf(id, 'comparison'));
  render(
    <TabRow
      navRef={createRef()}
      builds={builds}
      comparisons={comparisons}
      onAdd={vi.fn()}
      onCompare={vi.fn()}
    />,
  );
  return [...builds, ...comparisons];
};

const overIds = () =>
  [...document.querySelectorAll<HTMLElement>('[data-over]')].map((tab) => tab.dataset['tab']);

it('has no menu where every tab fits', () => {
  layOut(500);
  renderRow();
  expect(overIds()).toEqual([]);
  expect(screen.queryByRole('button', { name: /more$/ })).toBeNull();
});

it('puts the tabs with no room behind a menu, by kind, and opens the one picked', async () => {
  layOut(200);
  const tabs = renderRow();
  // The one on screen, a comparison, and the first build.
  expect(overIds()).toEqual(['b', 'c', 'e']);
  await userEvent.click(screen.getByRole('button', { name: '3 more' }));
  const items = (name: string) =>
    within(screen.getByRole('group', { name }))
      .getAllByRole('menuitem')
      .map((item) => item.textContent);
  expect(items('Builds')).toEqual(['Tab b', 'Tab c']);
  expect(items('Comparisons')).toEqual(['Tab e']);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Tab e' }));
  expect(tabs.map(({ tab }) => vi.mocked(tab.onPress).mock.calls.length)).toEqual([0, 0, 0, 0, 1]);
});

it('gives the focus to the menu of the rest as a tab is moved out of sight from its own', async () => {
  layOut(300);
  const [a, b, c, d] = [
    tabOf('a', 'build'),
    tabOf('b', 'build'),
    tabOf('c', 'build'),
    tabOf('d', 'build'),
  ];
  const navRef = createRef<HTMLElement>();
  const Moving = () => {
    const [isMoved, setMoved] = useState(false);
    const items = [{ id: 'right', label: 'Move right' }];
    const moving = { ...b, actions: { ...b.actions, items, onAction: () => setMoved(true) } };
    const builds = isMoved ? [a, c, moving, d] : [a, moving, c, d];
    return (
      <TabRow
        navRef={navRef}
        builds={builds}
        comparisons={[]}
        onAdd={vi.fn()}
        onCompare={undefined}
      />
    );
  };
  render(<Moving />);
  expect(overIds()).toEqual(['c']);
  await userEvent.click(screen.getByRole('button', { name: 'Actions for b' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move right' }));
  expect(overIds()).toEqual(['b']);
  await waitFor(() => {
    expect(document.activeElement).toBe(screen.getByRole('button', { name: '1 more' }));
  });
});
