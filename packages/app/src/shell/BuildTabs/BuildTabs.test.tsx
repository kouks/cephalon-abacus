import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';

import { BuildTabs } from './BuildTabs';

const BUILDS = [
  { id: 'a', name: 'Felarx' },
  { id: 'b', name: 'Laetum', label: 'Heat' },
];

const COMPARISONS = [{ id: 'c3', label: 'Heat', builds: ['a', 'b'] }];

const renderTabs = (builds = BUILDS, comparisons = COMPARISONS, archived: string[] = []) => {
  const handlers = {
    onSelect: vi.fn(),
    onAdd: vi.fn(),
    onCompare: vi.fn(),
    onDuplicate: vi.fn(),
    onMove: vi.fn(),
    onArchive: vi.fn(),
    onRestore: vi.fn(),
    onChangeWeapon: vi.fn(),
    onChangeCompared: vi.fn(),
    onRename: vi.fn(),
    onRemove: vi.fn(),
  };
  render(
    <BuildTabs
      builds={builds}
      comparisons={comparisons}
      archived={archived}
      selected="a"
      weapons={[...library.weapons.values()]}
      {...handlers}
    />,
  );
  return handlers;
};

it('marks the build on screen, and opens another by keyboard', async () => {
  const { onSelect } = renderTabs();
  expect(screen.getByRole('button', { name: 'A · Felarx' }).getAttribute('aria-current')).toBe(
    'page',
  );
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'B · Laetum · Heat' }));
  await userEvent.keyboard('{Enter}');
  expect(onSelect).toHaveBeenCalledWith('b');
  expect(screen.getByRole('button', { name: 'A · Compare · Heat' })).toBeTruthy();
});

it('labels a build from its menu, by keyboard', async () => {
  const { onRename } = renderTabs();
  await userEvent.tab();
  await userEvent.tab();
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Actions for A · Felarx' }),
  );
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard('{Enter}');
  const label = screen.getByRole('textbox', { name: 'Label' });
  expect(label).toHaveProperty('value', '');
  await userEvent.type(label, 'Viral');
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(onRename).toHaveBeenCalledWith('a', 'Viral');
});

it('duplicates a build from its menu', async () => {
  const { onDuplicate } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }));
  expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
    'Rename',
    'Change weapon',
    'Duplicate',
    'Move left',
    'Archive',
    'Remove',
  ]);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));
  expect(onDuplicate).toHaveBeenCalledWith('b');
});

it('asks before removing a build', async () => {
  const { onRemove } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
  expect(onRemove).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Remove build' }));
  expect(onRemove).toHaveBeenCalledWith('b');
});

it('keeps the last build, and adds one for the weapon picked, named, by keyboard', async () => {
  const { onAdd } = renderTabs([{ id: 'a', name: 'Felarx' }], []);
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.queryByRole('menuitem', { name: 'Remove' })).toBeNull();
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('button', { name: /Compare/ })).toBeNull();
  screen.getByRole('button', { name: 'Build' }).focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.tab();
  await userEvent.tab();
  // The weapon first, the name after (ABA-488).
  expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Weapon' }));
  await userEvent.keyboard('laetum');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));
  await userEvent.keyboard('Heat');
  expect(screen.getByText('B · Laetum · Heat')).toBeTruthy();
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(onAdd).toHaveBeenCalledWith('laetum', 'Heat');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it("changes a build's weapon from its menu, by keyboard", async () => {
  const { onChangeWeapon } = renderTabs();
  screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }).focus();
  await userEvent.keyboard('{Enter}');
  await userEvent.click(screen.getByRole('menuitem', { name: 'Change weapon' }));
  expect(screen.getByRole('dialog', { name: 'Change weapon' })).toBeTruthy();
  // Rename names it, not this.
  expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard('braton');
  await userEvent.keyboard('{ArrowDown}{Enter}');
  await userEvent.tab();
  await userEvent.keyboard('{Enter}');
  expect(onChangeWeapon).toHaveBeenCalledWith('b', 'braton');
});

it('opens a build’s menu by a right-click on its tab, as its chevron does (ABA-477)', async () => {
  const { onDuplicate } = renderTabs();
  await userEvent.pointer({
    keys: '[MouseRight]',
    target: screen.getByRole('button', { name: 'B · Laetum · Heat' }),
  });
  // Focus is in the menu, so the keyboard goes on from Shift+F10 or the Menu key.
  expect(screen.getByRole('menu').contains(document.activeElement)).toBe(true);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Duplicate' }));
  expect(onDuplicate).toHaveBeenCalledWith('b');
  expect(screen.queryByRole('menu')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.getByRole('menu')).toBeTruthy();
});

it('leaves a right-click on the add buttons to the browser, as they have no menu', () => {
  renderTabs();
  expect(fireEvent.contextMenu(screen.getByRole('button', { name: 'Compare' }))).toBe(true);
  expect(screen.queryByRole('menu')).toBeNull();
  expect(fireEvent.contextMenu(screen.getByRole('button', { name: 'A · Felarx' }))).toBe(false);
});

it('adds a comparison of the builds picked (ABA-486)', async () => {
  const { onCompare } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Compare' }));
  expect(screen.getByRole('dialog', { name: 'Add comparison' })).toBeTruthy();
  // Every build ticked as it opens, the header as the new tab will read.
  expect(screen.getByText('B · Compare · Felarx vs Laetum · Heat')).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Compare' }));
  expect(onCompare).toHaveBeenCalledWith(['a', 'b'], 'Felarx vs Laetum · Heat');
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('opens a comparison, and changes its builds from its menu (ABA-486)', async () => {
  const { onSelect, onChangeCompared } = renderTabs([...BUILDS, { id: 'd', name: 'Soma' }]);
  await userEvent.click(screen.getByRole('button', { name: 'A · Compare · Heat' }));
  expect(onSelect).toHaveBeenCalledWith('c3');
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Compare · Heat' }));
  expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
    'Rename',
    'Change builds',
    'Duplicate',
    'Archive',
    'Remove',
  ]);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Change builds' }));
  expect(
    screen.getByRole<HTMLInputElement>('checkbox', { name: 'B · Laetum · Heat' }).checked,
  ).toBe(true);
  await userEvent.click(screen.getByRole('checkbox', { name: 'C · Soma' }));
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(onChangeCompared).toHaveBeenCalledWith('c3', ['a', 'b', 'd']);
});

it('renames and removes a comparison, its builds left (ABA-486)', async () => {
  const { onRename, onRemove } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Compare · Heat' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
  const label = screen.getByRole('textbox', { name: 'Label' });
  expect(label).toHaveProperty('value', 'Heat');
  await userEvent.clear(label);
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));
  expect(onRename).toHaveBeenCalledWith('c3', '');
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Compare · Heat' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }));
  expect(
    screen.getByText("A · Compare · Heat goes. Its builds stay. This can't be undone."),
  ).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Remove comparison' }));
  expect(onRemove).toHaveBeenCalledWith('c3');
});

it('lists the builds and the comparisons apart, the comparisons ruled off (ABA-487)', () => {
  renderTabs();
  const builds = screen.getByRole('list', { name: 'Builds' });
  const comparisons = screen.getByRole('list', { name: 'Comparisons' });
  expect(within(builds).getAllByRole('listitem')).toHaveLength(2);
  expect(within(comparisons).getByRole('button', { name: 'A · Compare · Heat' })).toBeTruthy();
  expect(comparisons.parentElement?.contains(screen.getByRole('button', { name: 'Compare' }))).toBe(
    true,
  );
});

it('has no comparisons side with one build and none to show (ABA-487)', () => {
  renderTabs([{ id: 'a', name: 'Felarx' }], []);
  expect(screen.getByRole('list', { name: 'Builds' })).toBeTruthy();
  expect(screen.queryByRole('list', { name: 'Comparisons' })).toBeNull();
});

it('moves a tab from its menu, where there is room (ABA-489)', async () => {
  const { onMove } = renderTabs();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.queryByRole('menuitem', { name: 'Move left' })).toBeNull();
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move right' }));
  expect(onMove).toHaveBeenCalledWith('a', 'b');
  await userEvent.click(screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }));
  expect(screen.queryByRole('menuitem', { name: 'Move right' })).toBeNull();
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move left' }));
  expect(onMove).toHaveBeenLastCalledWith('b', 'a');
});

it('hides what is archived but the one on screen, marked, its menu restoring it (ABA-490)', async () => {
  const { onRestore, onArchive } = renderTabs([...BUILDS, { id: 'c', name: 'Soma' }], COMPARISONS, [
    'a',
    'c3',
  ]);
  const builds = screen.getByRole('list', { name: 'Builds' });
  expect(
    within(builds)
      .getAllByRole('button', { name: /^[A-Z] · / })
      .map((tab) => tab.textContent),
  ).toEqual(['A · Felarx Archived', 'B · Laetum · Heat', 'C · Soma']);
  expect(screen.queryByRole('list', { name: 'Comparisons' })?.textContent ?? '').not.toContain(
    'Compare ·',
  );
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
    'Rename',
    'Change weapon',
    'Duplicate',
    'Restore',
    'Remove',
  ]);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Restore' }));
  expect(onRestore).toHaveBeenCalledWith('a');
  await userEvent.click(screen.getByRole('button', { name: 'Actions for B · Laetum · Heat' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Archive' }));
  expect(onArchive).toHaveBeenCalledWith('b');
});

it('keeps the last build shown in the tabs (ABA-490)', async () => {
  renderTabs(BUILDS, [], ['b']);
  await userEvent.click(screen.getByRole('button', { name: 'Actions for A · Felarx' }));
  expect(screen.queryByRole('menuitem', { name: 'Archive' })).toBeNull();
  expect(screen.queryByRole('menuitem', { name: 'Remove' })).toBeNull();
});

it('lists what is archived at the nav’s end, each opened or restored there (ABA-490)', async () => {
  const { onSelect, onRestore } = renderTabs(BUILDS, COMPARISONS, ['b', 'c3']);
  await userEvent.click(screen.getByRole('button', { name: 'Archive' }));
  const archive = screen.getByRole('dialog', { name: 'Archive' });
  expect(
    within(archive)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['Laetum · Heat', 'Compare · Heat']);
  await userEvent.click(within(archive).getByRole('button', { name: 'Restore Compare · Heat' }));
  expect(onRestore).toHaveBeenCalledWith('c3');
  await userEvent.click(within(archive).getByRole('button', { name: 'Laetum · Heat' }));
  expect(onSelect).toHaveBeenCalledWith('b');
  expect(screen.queryByRole('dialog', { name: 'Archive' })).toBeNull();
});

it('has no archive while nothing is archived', () => {
  renderTabs();
  expect(screen.queryByRole('button', { name: 'Archive' })).toBeNull();
});

it('ticks the builds shown as a comparison opens, not those archived (ABA-490)', async () => {
  renderTabs([...BUILDS, { id: 'd', name: 'Soma' }].reverse(), [], ['a']);
  await userEvent.click(screen.getByRole('button', { name: 'Compare' }));
  expect(screen.getByText('A · Compare · Soma vs Laetum · Heat')).toBeTruthy();
});
