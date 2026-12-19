import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS, MELEE_WORDS } from '@/format/attackWords';
import * as bars from '@/graphs/BarSeries/BarSeries.css';
import { DEFAULT_GRAPHS, DEFAULT_GROUP_GRAPHS, TEMPLATES } from '@/sample/layout';
import type { Picked } from '@/sample/picks';
import { felarx, gram } from '@/testing/fight';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { GraphsView } from './GraphsView';

/** The view with the bar and shot it picks kept, as the section keeps them. */
const Picking = () => {
  const [picked, setPicked] = useState<Picked>();
  return (
    <GraphsView
      words={GUN_WORDS}
      fight={felarx.fight}
      library={library}
      onWindow={vi.fn()}
      graphs={DEFAULT_GRAPHS}
      onGraphs={vi.fn()}
      shown={[]}
      onToggleKind={vi.fn()}
      {...(picked !== undefined && { picked })}
      onPick={setPicked}
    />
  );
};

afterEach(() => {
  vi.restoreAllMocks();
});

it('opens the shot of a bar clicked under its graph, and moves to the next and closes it', async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, width: 1000 }),
  );
  render(<Picking />);
  const slider = screen.getByRole('slider', { name: 'Damage' });
  // The bars' own plot takes the click, under the slider React Aria draws over them.
  const plot = must(slider.closest(`.${bars.plot}`)?.parentElement, 'No plot');
  fireEvent.pointerDown(plot, { clientX: 1 });
  const shot = screen.getByRole('region', { name: 'Shot 1' });
  // The Felarx swaps to its form, which starts a magazine of its own (ABA-401).
  expect(within(shot).getByText('At 0 s · magazine 1')).toBeTruthy();
  expect(
    within(shot).getByRole('button', { name: 'Previous shot' }).getAttribute('aria-disabled'),
  ).toBe('true');
  await userEvent.click(within(shot).getByRole('button', { name: 'Shot 2' }));
  expect(screen.getByRole('region', { name: 'Shot 2' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Close the shot' }));
  expect(screen.queryByRole('region', { name: /^Shot / })).toBeNull();
});

it('opens a shot by Enter on its graph, under that graph alone', async () => {
  render(<Picking />);
  screen.getByRole('slider', { name: 'Damage' }).focus();
  await userEvent.keyboard('{Enter}');
  const shot = screen.getByRole('region', { name: 'Shot 1' });
  expect(within(shot).getByRole('table', { name: 'Pellets of shot 1' })).toBeTruthy();
  expect(screen.getAllByRole('region', { name: /^Shot / })).toHaveLength(1);
});

it('splits what it dealt by source, crit tier and damage type', async () => {
  render(<Picking />);
  const table = () => screen.getByRole('table', { name: 'What it dealt' });
  const first = () => within(table()).getAllByRole('columnheader')[0]?.textContent;
  expect(first()).toBe('Source');
  await userEvent.click(screen.getByRole('radio', { name: 'By crit tier' }));
  expect(first()).toBe('Crit tier');
  expect(within(table()).getByRole('rowheader', { name: 'Yellow' })).toBeTruthy();
  await userEvent.click(screen.getByRole('radio', { name: 'By damage type' }));
  expect(first()).toBe('Damage type');
  expect(within(table()).getByRole('rowheader', { name: 'Impact' })).toBeTruthy();
});

it('draws a group’s targets, and splits what it dealt by enemy and by whom it reached (ABA-600)', async () => {
  render(
    <GraphsView
      words={GUN_WORDS}
      fight={groupMedianRun}
      library={library}
      onWindow={vi.fn()}
      graphs={DEFAULT_GROUP_GRAPHS}
      onGraphs={vi.fn()}
      shown={['fallen']}
      onToggleKind={vi.fn()}
      onPick={vi.fn()}
    />,
  );
  expect(screen.getByRole('img', { name: 'Targets: 11 targeted · 7 died of splash' })).toBeTruthy();
  expect(screen.getByRole('slider', { name: 'Kills' })).toBeTruthy();
  const legend = screen.getByRole('list', { name: 'Damage in the window' });
  expect(legend.textContent).toMatch(/^The target.*Splash.*Group’s health/);
  const heads = () => screen.getAllByRole('columnheader').map(({ textContent }) => textContent);
  await userEvent.click(screen.getByRole('radio', { name: 'By enemy' }));
  expect(heads()).toEqual(['Enemy', 'Amount', 'DPS']);
  expect(screen.getByRole('rowheader', { name: 'Heavy Gunner Eximus 1' })).toBeTruthy();
  await userEvent.click(screen.getByRole('radio', { name: 'Target and splash' }));
  expect(heads()).toEqual(['Reached', 'Amount', 'Enemies', 'DPS']);
  expect(screen.getAllByRole('rowheader', { name: 'Direct hits' })).toHaveLength(2);
});

it('draws a melee run’s combo counter, its legend in hits and its multiplier (ABA-385)', () => {
  render(
    <GraphsView
      words={MELEE_WORDS}
      fight={gram.fight}
      library={library}
      onWindow={vi.fn()}
      graphs={TEMPLATES.filter(({ id }) => id === 'combo')}
      onGraphs={vi.fn()}
      shown={[]}
      onToggleKind={vi.fn()}
      onPick={vi.fn()}
    />,
  );
  const legend = screen.getByRole('list', { name: 'Combo in the window' });
  expect(legend.textContent).toContain('Combo counter');
  expect(legend.textContent).toContain('4 hits · 1x');
});
