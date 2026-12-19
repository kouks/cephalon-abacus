import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { EventKind, FightEvent } from '../events';
import { EventStrip } from './EventStrip';

const EVENTS: readonly FightEvent[] = [
  { kind: 'reload', t: 2, until: 3.4 },
  { kind: 'reload', t: 6, until: 7.4 },
  { kind: 'death', t: 8.4 },
];

it('sums the events up, and shows or hides a kind from its menu, by keyboard', async () => {
  const handleToggle = vi.fn();
  render(<EventStrip events={EVENTS} end={10} shown={['death']} onToggle={handleToggle} />);
  expect(screen.getByText('2 reloads · death')).toBeTruthy();
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Events shown' }));
  await userEvent.keyboard('{Enter}');
  expect(screen.queryByRole('menuitemcheckbox', { name: /Kills elsewhere/ })).toBeNull();
  expect(screen.getByRole('menuitemcheckbox', { name: 'Reloads', checked: false })).toBeTruthy();
  expect(screen.getByRole('menuitemcheckbox', { name: 'Death', checked: true })).toBeTruthy();
  await userEvent.keyboard('{Home}{Enter}');
  expect(handleToggle).toHaveBeenLastCalledWith('reload', true);
  expect(screen.getByRole('menu')).toBeTruthy();
});

it('marks the kinds shown in the window, a band with its name and length', () => {
  const { unmount } = render(
    <EventStrip events={EVENTS} end={10} shown={['reload', 'death']} onToggle={vi.fn()} />,
  );
  expect(document.querySelector('[title="Enemy dies at 8.4 s"]')).not.toBeNull();
  expect(document.querySelector('[title="Reload at 2 s"]')?.textContent).toBe('Reload · 1.4 s');
  unmount();
  render(
    <EventStrip events={EVENTS} start={4} end={8} shown={['reload', 'death']} onToggle={vi.fn()} />,
  );
  expect(document.querySelector('[title="Reload at 2 s"]')).toBeNull();
  expect(document.querySelector('[title="Enemy dies at 8.4 s"]')).toBeNull();
  expect(document.querySelector('[title="Reload at 6 s"]')).not.toBeNull();
});

it('counts a group’s kills and marks them on a line of their own, until they are turned off (ABA-600)', () => {
  const fallen: readonly FightEvent[] = [
    { kind: 'reload', t: 2, until: 3.4 },
    { kind: 'fallen', t: 5 },
    { kind: 'fallen', t: 8 },
    { kind: 'cleared', t: 8 },
  ];
  const tip = { title: 'Killed at 5 s', heading: 'Lancer 1', rows: [], notes: [] };
  const kills = [{ id: 'one', t: 5, role: 'fodder', isHollow: true, count: 1, tip }] as const;
  const strip = (shown: readonly EventKind[]) => (
    <EventStrip events={fallen} kills={kills} end={10} shown={shown} onToggle={vi.fn()} />
  );
  const { rerender } = render(strip(['reload', 'fallen', 'cleared']));
  expect(screen.getByText('1 reload · 2 kills')).toBeTruthy();
  expect(screen.getByRole('slider', { name: 'Kills' })).toBeTruthy();
  expect(document.querySelector('[title="The group is cleared at 8 s"]')?.textContent).toBe('⚑');
  expect(screen.queryByText('●')).toBeNull();
  rerender(strip(['reload', 'cleared']));
  expect(screen.queryByRole('slider', { name: 'Kills' })).toBeNull();
});

it('draws an Incarnon swap as a band with its length, the form after it, and a melee swap as a glyph (ABA-401)', () => {
  const swaps: readonly FightEvent[] = [
    { kind: 'swap', t: 1.5, until: 3 },
    { kind: 'incarnon', t: 3, until: 9 },
    { kind: 'swap', t: 9 },
  ];
  render(<EventStrip events={swaps} end={10} shown={['incarnon', 'swap']} onToggle={vi.fn()} />);
  const textOf = (title: string) => document.querySelector(`[title="${title}"]`)?.textContent;
  expect(textOf('Incarnon swap at 1.5 s')).toBe('Incarnon swap · 1.5 s');
  expect(textOf('Incarnon form at 3 s')).toBe('Incarnon form · 6 s');
  expect(textOf('Incarnon swap at 9 s')).toBe('◆');
});

it('marks each cast with its glyph, named by its module where it has one (ABA-390)', () => {
  const casts: readonly FightEvent[] = [
    { kind: 'cast', t: 2, label: 'Resupply cast' },
    { kind: 'cast', t: 4 },
  ];
  render(<EventStrip events={casts} end={10} shown={['cast']} onToggle={vi.fn()} />);
  expect(document.querySelector('[title="Resupply cast at 2 s"]')?.textContent).toBe('✦');
  expect(document.querySelector('[title="Ability cast at 4 s"]')?.textContent).toBe('✦');
});
