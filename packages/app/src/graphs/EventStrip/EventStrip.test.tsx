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
