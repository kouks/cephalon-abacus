import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { GUN_WORDS, MELEE_WORDS } from '@/format/attackWords';
import { readingAt } from '@/sample/reading';
import { DEFAULT_GROUPS, lanesOf, shownLanes } from '@/sample/timelineLanes';
import { gram } from '@/testing/fight';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';
import { felarxMedianRun as fight } from '@/testing/runs';

import { TimelineView } from './TimelineView';

const lanes = lanesOf(fight, library, { weapon: 'Felarx', words: GUN_WORDS });

const renderView = (onToggleGroup = vi.fn()) =>
  render(
    <TimelineView
      words={GUN_WORDS}
      fight={fight}
      library={library}
      lanes={lanes}
      onWindow={vi.fn()}
      shown={[]}
      onToggleKind={vi.fn()}
      groups={DEFAULT_GROUPS}
      onToggleGroup={onToggleGroup}
    />,
  );

/** What the cursor's slider says, through its description. */
const described = (slider: HTMLElement) =>
  document.getElementById(slider.getAttribute('aria-describedby') ?? '')?.textContent;

it('reads every row at a moment the arrow keys move the cursor to', async () => {
  renderView();
  const slider = screen.getByRole<HTMLInputElement>('slider', { name: 'Time' });
  expect(described(slider)).toBe('Move to read every row');
  act(() => slider.focus());
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
  const t = Number(slider.value);
  expect(t).toBeCloseTo(0.3);
  const { title, sections } = readingAt(shownLanes(lanes, DEFAULT_GROUPS), t);
  const rows = sections.flatMap((section) => section.rows);
  expect(rows.map(({ key }) => key)).toEqual([
    'weapon',
    ...lanes.buffs.map(({ key }) => key),
    ...lanes.debuffs.map(({ key }) => key),
  ]);
  expect(described(slider)).toBe(
    [title, ...rows.map(({ label, value }) => `${label}: ${value}`)].join('. '),
  );
  expect(described(slider)).toMatch(/^At 0\.3 s\. Felarx: magazine 1, 1 shot fired\./);
  act(() => slider.blur());
  expect(described(slider)).toBe('Move to read every row');
});

it('turns a group of rows on, with how many it has', async () => {
  const onToggleGroup = vi.fn();
  renderView(onToggleGroup);
  const layers = screen.getByRole('button', { name: `Layers ${String(lanes.layers.length)}` });
  expect(layers.getAttribute('aria-pressed')).toBe('false');
  await userEvent.click(layers);
  expect(onToggleGroup).toHaveBeenCalledWith('layers', true);
  expect(screen.getByRole('button', { name: 'Weapon' }).getAttribute('aria-pressed')).toBe('true');
});

it('draws each status’s lane as a picture that says its procs, most stacks and uptime', () => {
  renderView();
  for (const { label } of lanes.debuffs) {
    expect(
      screen.getByRole('img', { name: new RegExp(`^${label}: \\d+ procs?, at most`) }),
    ).toBeTruthy();
  }
});

it('draws a melee weapon’s combo counter under its lane, read in hits and its multiplier', () => {
  const melee = lanesOf(gram.fight, library, { weapon: 'Gram Prime', words: MELEE_WORDS });
  render(
    <TimelineView
      words={MELEE_WORDS}
      fight={gram.fight}
      library={library}
      lanes={melee}
      onWindow={vi.fn()}
      shown={[]}
      onToggleKind={vi.fn()}
      groups={['weapon']}
      onToggleGroup={vi.fn()}
    />,
  );
  expect(screen.getByText('Combo counter')).toBeTruthy();
  const slider = screen.getByRole<HTMLInputElement>('slider', { name: 'Time' });
  act(() => slider.focus());
  expect(described(slider)).toMatch(/Combo counter: 1 hit · 1x$/);
});

it('draws a battle group’s enemies, reads its target, and pins one enemy’s statuses (ABA-602)', async () => {
  const onPin = vi.fn<(enemy: number | undefined) => void>();
  const view = (pinned?: number) => (
    <TimelineView
      words={GUN_WORDS}
      fight={groupMedianRun}
      library={library}
      lanes={lanesOf(groupMedianRun, library, { weapon: 'Felarx', words: GUN_WORDS, pinned })}
      onWindow={vi.fn()}
      shown={[]}
      onToggleKind={vi.fn()}
      groups={DEFAULT_GROUPS}
      onToggleGroup={vi.fn()}
      onPin={onPin}
    />
  );
  const { rerender } = render(view());
  expect(screen.getByRole('button', { name: 'Enemies 18', pressed: true })).toBeTruthy();
  expect(
    screen.getByRole('img', { name: 'Lancer 3: never the target, died at 6.2 s' }),
  ).toBeTruthy();
  expect(screen.getByText('A rule where the target changes')).toBeTruthy();
  const slider = screen.getByRole<HTMLInputElement>('slider', { name: 'Time' });
  act(() => slider.focus());
  expect(described(slider)).toContain('Enemies alive: 17 of 18');
  await userEvent.click(screen.getByRole('button', { name: /Debuffs on/ }));
  await userEvent.click(screen.getByRole('option', { name: 'Heavy Gunner Eximus 2' }));
  const pinned = onPin.mock.lastCall?.[0];
  rerender(view(pinned));
  expect(screen.getByRole('button', { name: /Debuffs on/ }).textContent).toContain(
    'Heavy Gunner Eximus 2',
  );
  expect(screen.queryByText('A rule where the target changes')).toBeNull();
});

it('has no toggle for enemies where the run has one', () => {
  renderView();
  expect(screen.queryByRole('button', { name: /^Enemies/ })).toBeNull();
  expect(screen.queryByRole('button', { name: /Debuffs on/ })).toBeNull();
});
