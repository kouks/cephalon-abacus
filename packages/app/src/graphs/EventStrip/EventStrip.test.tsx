import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { FightEvent } from '../events';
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

it('marks each Incarnon swap with its glyph, and the form as a band with its length (ABA-339)', () => {
  const swaps: readonly FightEvent[] = [
    { kind: 'incarnon', t: 1.5, until: 9 },
    { kind: 'incarnon', t: 1.5 },
    { kind: 'incarnon', t: 9 },
  ];
  render(<EventStrip events={swaps} end={10} shown={['incarnon']} onToggle={vi.fn()} />);
  expect(document.querySelector('[title="Incarnon swap at 9 s"]')?.textContent).toBe('◆');
  const marks = [...document.querySelectorAll('[title="Incarnon swap at 1.5 s"]')];
  // The band first, so the glyph is drawn over it.
  expect(marks.map(({ textContent }) => textContent)).toEqual(['Incarnon form · 7.5 s', '◆']);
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
