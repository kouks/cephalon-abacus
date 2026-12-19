import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';

import { GUN_WORDS } from '@/format/attackWords';
import { formatStat } from '@/format/numbers';
import { STORAGE_KEY } from '@/sample/stored';
import { felarx } from '@/testing/fight';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { memoryStorage } from '@/testing/storage';

import { SampleRunSection } from './SampleRunSection';

const renderRun = (storage = memoryStorage(), fight = felarx.fight) => {
  const view = render(
    <SampleRunSection
      words={GUN_WORDS}
      library={library}
      weapon="Felarx"
      title="Run 1"
      pick="Median"
      fight={fight}
      storage={storage}
    />,
  );
  return { ...view, storage };
};

const graphTitles = () =>
  screen
    .getAllByRole('heading', { level: 3 })
    .map(({ textContent }) => textContent)
    .filter((title) => title !== 'What it dealt');

const legendOf = (title: string) =>
  within(screen.getByRole('list', { name: `${title} in the window` }))
    .getAllByRole('listitem')
    .map(({ textContent }) => textContent);

const act = async (graph: string, ...path: RegExp[]) => {
  await userEvent.click(screen.getByRole('button', { name: `Actions for ${graph}` }));
  for (const name of path) await userEvent.click(await screen.findByRole('menuitem', { name }));
};

it('draws damage and DoT on one time axis, the run’s events over them, and its timeline', async () => {
  renderRun();
  expect(graphTitles()).toEqual(['Damage', 'DoT by status']);
  expect(screen.getByRole('tab', { name: 'Graphs 2' })).toBeTruthy();
  expect(screen.getByText(/^Median · killed in .* · \d+ reloads?$/)).toBeTruthy();
  expect(screen.getByRole('slider', { name: 'Damage' })).toBeTruthy();
  expect(legendOf('Damage')).toEqual(expect.arrayContaining([expect.stringMatching(/^Health/)]));
  await userEvent.click(screen.getByRole('button', { name: 'Events shown' }));
  expect(screen.getByRole('menuitemcheckbox', { name: /Kills elsewhere/ })).toBeTruthy();
  await userEvent.keyboard('{Escape}');
  await userEvent.click(screen.getByRole('tab', { name: /^Timeline/ }));
  expect(screen.getByText('Galvanized Hell')).toBeTruthy();
});

it('marks how long the Felarx swaps to its Incarnon form, until the swaps are turned off (ABA-401)', async () => {
  renderRun();
  const [first] = felarx.fight.timeline.events.filter((event) => event.kind === 'swap');
  const swap = `[title="Incarnon swap at ${formatStat(first?.t ?? 0)} s"]`;
  const marks = () => [...document.querySelectorAll(swap)].map(({ textContent }) => textContent);
  expect(marks()).toEqual([
    `Incarnon swap · ${formatStat((first?.until ?? 0) - (first?.t ?? 0))} s`,
  ]);
  await userEvent.click(screen.getByRole('button', { name: 'Events shown' }));
  await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Incarnon swaps' }));
  expect(marks()).toEqual([]);
});

it('turns a graph on by its toggle, keeps the layout, and removes a graph', async () => {
  const { storage, unmount } = renderRun();
  await userEvent.click(screen.getByRole('button', { name: 'Incarnon gauge', pressed: false }));
  expect(graphTitles()).toEqual(['Damage', 'DoT by status', 'Incarnon gauge']);
  unmount();
  renderRun(storage);
  expect(graphTitles()).toEqual(['Damage', 'DoT by status', 'Incarnon gauge']);
  await act('DoT by status', /^Remove graph/);
  expect(graphTitles()).toEqual(['Damage', 'Incarnon gauge']);
  expect(storage.kept.get(STORAGE_KEY)).not.toContain('"dot"');
});

it('shows and hides a graph’s series, one split of direct damage at a time, and moves it', async () => {
  renderRun();
  await act('Damage', /^Series/);
  const series = (name: string) => screen.getByRole('menuitemcheckbox', { name });
  await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Health' }));
  await userEvent.click(series('Direct by damage type'));
  expect(series('Health').getAttribute('aria-checked')).toBe('false');
  expect(series('Direct by crit tier').getAttribute('aria-checked')).toBe('false');
  await userEvent.keyboard('{Escape}{Escape}');
  const legend = legendOf('Damage');
  expect(legend).not.toEqual(expect.arrayContaining([expect.stringMatching(/^Health/)]));
  expect(legend).toEqual(expect.arrayContaining([expect.stringMatching(/^Slash/)]));
  expect(legend).not.toEqual(expect.arrayContaining([expect.stringMatching(/^White/)]));
  await act('Damage', /^Move down/);
  expect(graphTitles()).toEqual(['DoT by status', 'Damage']);
});

it('puts a graph of its own together', async () => {
  renderRun();
  await userEvent.click(screen.getByRole('button', { name: 'Custom graph' }));
  const dialog = screen.getByRole('dialog', { name: 'Custom graph' });
  const add = () => within(dialog).getByRole('button', { name: 'Add graph' });
  expect(add().getAttribute('aria-disabled')).toBe('true');
  await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Armor' }));
  await userEvent.click(add());
  expect(graphTitles()).toEqual(['Damage', 'DoT by status', 'Custom']);
});

it('picks a window by the overview’s edges or the Select, and goes back to the whole run', async () => {
  renderRun();
  screen.getByRole('slider', { name: /^Start/ }).focus();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  expect(screen.getByRole('button', { name: /^0\.2 to [\d.]+ s/ })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Whole run' }));
  expect(screen.queryByRole('button', { name: 'Whole run' })).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: /^Whole run/ }));
  await userEvent.click(screen.getByRole('option', { name: 'Incarnon form 1' }));
  expect(screen.getByRole('button', { name: /^Incarnon form 1/ })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Whole run' })).toBeTruthy();
});

it('picks a target’s stretch of a group’s run as the window, by its name (ABA-599)', async () => {
  renderRun(memoryStorage(), groupMedianRun);
  await userEvent.click(screen.getByRole('button', { name: /^Whole run/ }));
  const targets = within(screen.getByRole('group', { name: 'Targets' }));
  await userEvent.click(targets.getByRole('option', { name: /^Bombard 1/ }));
  expect(screen.getByRole('button', { name: /^Bombard 1/ })).toBeTruthy();
  await userEvent.click(screen.getByRole('tab', { name: /^Events/ }));
  const events = within(screen.getByRole('table', { name: 'Events in the window' }));
  expect(events.getByRole('row', { name: /Kill Bombard 1 By a hit/ })).toBeTruthy();
});

it('waits for its run', () => {
  render(
    <SampleRunSection
      words={GUN_WORDS}
      library={library}
      weapon="Felarx"
      title="Run 1"
      storage={memoryStorage()}
    />,
  );
  expect(screen.getByRole('heading', { name: 'Run 1' })).toBeTruthy();
  expect(screen.getByText('Running the sample run')).toBeTruthy();
});

it('has graphs of its own for a group’s run, and keeps them apart from one enemy’s (ABA-600)', async () => {
  const { storage, unmount } = renderRun(memoryStorage(), groupMedianRun);
  expect(graphTitles()).toEqual(['Damage', 'DoT by status', 'Enemies alive']);
  await userEvent.click(screen.getByRole('button', { name: 'Target’s health', pressed: false }));
  unmount();
  const one = renderRun(storage);
  expect(graphTitles()).toEqual(['Damage', 'DoT by status']);
  one.unmount();
  renderRun(storage, groupMedianRun);
  expect(graphTitles().at(-1)).toBe('Target’s health');
});

it('has a tab of a group’s enemies, and none of one enemy (ABA-601)', async () => {
  const { unmount } = renderRun(memoryStorage(), groupMedianRun);
  await userEvent.click(screen.getByRole('tab', { name: 'Enemies 18' }));
  expect(screen.getByRole('table', { name: 'By kind' })).toBeTruthy();
  unmount();
  renderRun(memoryStorage());
  expect(screen.queryByRole('tab', { name: /^Enemies/ })).toBeNull();
});

it('keeps the enemy whose statuses are pinned while another view is open (ABA-602)', async () => {
  renderRun(memoryStorage(), groupMedianRun);
  const pin = () => screen.getByRole('button', { name: /Debuffs on/ });
  await userEvent.click(screen.getByRole('tab', { name: /^Timeline/ }));
  await userEvent.click(pin());
  await userEvent.click(screen.getByRole('option', { name: 'Lancer 11' }));
  await userEvent.click(screen.getByRole('tab', { name: /^Graphs/ }));
  await userEvent.click(screen.getByRole('tab', { name: /^Timeline/ }));
  expect(pin().textContent).toContain('Lancer 11');
});
