import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { STORAGE_KEY } from '@/sample/stored';
import { felarx } from '@/testing/fight';
import { library } from '@/testing/library';
import { memoryStorage } from '@/testing/storage';

import { SampleRunSection } from './SampleRunSection';

const renderRun = (storage = memoryStorage()) => {
  const view = render(
    <SampleRunSection
      library={library}
      title="Run 1"
      pick="Median"
      fight={felarx.fight}
      storage={storage}
    />,
  );
  return { ...view, storage };
};

const graphTitles = () =>
  screen
    .getAllByRole('heading', { level: 2 })
    .map(({ textContent }) => textContent)
    .filter((title) => title !== 'Run 1');

it('draws damage, buffs and enemy debuffs on one time axis, and the run’s events', () => {
  renderRun();
  expect(graphTitles()).toEqual(['Damage', 'Buffs', 'Enemy debuffs']);
  expect(screen.getByText(/^Median · killed in .* · \d+ reloads?$/)).toBeTruthy();
  const events = screen.getByRole('group', { name: 'Events shown' });
  expect(within(events).getByRole('button', { name: /Kills elsewhere/ })).toBeTruthy();
  expect(within(events).getByRole('button', { name: /Death/ })).toBeTruthy();
  expect(within(events).getByRole('button', { name: /Incarnon/ })).toBeTruthy();
  expect(screen.getByRole('slider', { name: 'Damage' })).toBeTruthy();
  expect(screen.getByText('Galvanized Hell')).toBeTruthy();
});

it('adds a graph from a template, keeps the layout, and removes a graph', async () => {
  const { storage, unmount } = renderRun();
  const add = screen.getByRole('group', { name: 'Add a graph' });
  await userEvent.click(within(add).getByRole('button', { name: 'Incarnon gauge' }));
  expect(graphTitles()).toEqual(['Damage', 'Buffs', 'Enemy debuffs', 'Incarnon gauge']);
  expect(within(add).queryByRole('button', { name: 'Incarnon gauge' })).toBeNull();
  unmount();
  renderRun(storage);
  expect(graphTitles()).toEqual(['Damage', 'Buffs', 'Enemy debuffs', 'Incarnon gauge']);
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Buffs' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Remove graph' }));
  expect(graphTitles()).toEqual(['Damage', 'Enemy debuffs', 'Incarnon gauge']);
  expect(storage.kept.get(STORAGE_KEY)).not.toContain('"buffs"');
});

it('adds and removes a graph’s series, and moves a graph up', async () => {
  renderRun();
  await userEvent.click(screen.getByRole('button', { name: /Remove.*Health/ }));
  expect(screen.queryByRole('button', { name: /Remove.*Health/ })).toBeNull();
  const [series] = screen.getAllByRole('button', { name: 'Series' });
  await userEvent.click(series ?? document.body);
  await userEvent.click(screen.getByRole('menuitem', { name: 'Armor' }));
  expect(screen.getByRole('button', { name: /Remove.*Armor/ })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Actions for Enemy debuffs' }));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Move graph up' }));
  expect(graphTitles()).toEqual(['Damage', 'Enemy debuffs', 'Buffs']);
});

it('picks a range by the top graph’s edges, says what it dealt, and clears it', async () => {
  renderRun();
  const add = screen.getByRole('group', { name: 'Add a graph' });
  await userEvent.click(within(add).getByRole('button', { name: 'Incarnon gauge' }));
  expect(screen.getAllByRole('slider', { name: /^Start/ })).toHaveLength(1);
  screen.getByRole('slider', { name: /^Start/ }).focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  expect(screen.getByText(/^0\.2 to [\d.]+ s: [\d,]+ damage, [\d,]+ DPS$/)).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Clear range' }));
  expect(screen.getByText('Drag across a graph to pick a stretch of the run.')).toBeTruthy();
});

it('waits for its run', () => {
  render(<SampleRunSection library={library} title="Run 1" storage={memoryStorage()} />);
  expect(screen.getByRole('heading', { name: 'Run 1' })).toBeTruthy();
  expect(screen.getByText('Running the sample run')).toBeTruthy();
});
