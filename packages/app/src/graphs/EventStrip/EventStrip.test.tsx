import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { FightEvent } from '../events';
import { EventStrip } from './EventStrip';

const EVENTS: readonly FightEvent[] = [
  { kind: 'reload', t: 2, until: 3.4 },
  { kind: 'death', t: 8.4 },
];

it('offers a toggle for each kind that happened, by keyboard', async () => {
  const handleToggle = vi.fn();
  render(<EventStrip events={EVENTS} end={10} shown={['death']} onToggle={handleToggle} />);
  expect(screen.queryByRole('button', { name: /Kills elsewhere/ })).toBeNull();
  await userEvent.tab();
  expect(document.activeElement?.textContent).toContain('Reloads');
  await userEvent.keyboard(' ');
  expect(handleToggle).toHaveBeenLastCalledWith('reload', true);
});

it('marks only the kinds shown', () => {
  render(<EventStrip events={EVENTS} end={10} shown={['death']} onToggle={vi.fn()} />);
  expect(document.querySelector('[title="Enemy dies at 8.4 s"]')).not.toBeNull();
  expect(document.querySelector('[title^="Reload"]')).toBeNull();
});
