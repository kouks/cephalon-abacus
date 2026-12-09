import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { library } from '@/testing/library';

import type { TargetPicks } from '../target';
import { TargetColumns } from './TargetColumns';

const Walk = () => {
  const [picks, setPicks] = useState<TargetPicks>({});
  return <TargetColumns library={library} picks={picks} onChange={setPicks} />;
};

const focused = () => document.activeElement;

it('opens each column as the one before is picked, and moves between them by arrows', async () => {
  render(<Walk />);
  expect(screen.queryByRole('listbox', { name: 'Factions' })).toBeNull();
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  expect(screen.getByRole('listitem').textContent).toBe('One enemy');

  await userEvent.tab();
  await userEvent.tab();
  expect(focused()?.textContent).toContain('Grineer');
  await userEvent.keyboard('{Enter}');
  expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
    'One enemy',
    'Grineer',
  ]);

  await userEvent.keyboard('{ArrowRight}');
  expect(focused()).toBe(screen.getByRole('searchbox', { name: 'Search enemies' }));
  await userEvent.keyboard('{ArrowLeft}');
  expect(focused()?.getAttribute('aria-selected')).toBe('true');
  expect(focused()?.textContent).toContain('Grineer');
});

it('says why a battle group cannot be picked', () => {
  render(<Walk />);
  const group = screen.getByRole<HTMLInputElement>('radio', { name: /^Battle group/ });
  expect(group.disabled).toBe(true);
  expect(screen.getByText('Coming later: fights against several enemies at once')).toBeTruthy();
});
