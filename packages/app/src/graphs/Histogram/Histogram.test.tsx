import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Histogram } from './Histogram';

/** Bins of a second from 8 s: runs 0 and 4, none, 2, 3; 1 is last. */
const TIMES = [8, 12, 10, 11, 8.5];

it('picks a bin’s run by keyboard, stepping over an empty bin', async () => {
  const handleSelect = vi.fn<(run: number) => void>();
  render(<Histogram label="Runs" times={TIMES} bins={4} selected={4} onSelect={handleSelect} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('slider', { name: 'Runs' }));
  await userEvent.keyboard('{ArrowRight}');
  expect(handleSelect).toHaveBeenLastCalledWith(2);
});

it('gives the quantiles as the engine takes them', () => {
  render(<Histogram label="Runs" times={TIMES} bins={4} onSelect={vi.fn()} />);
  expect(screen.getByText('p10').nextElementSibling?.textContent).toBe('8 s');
  expect(screen.getByText('median').nextElementSibling?.textContent).toBe('10 s');
  expect(screen.getByText('p90').nextElementSibling?.textContent).toBe('12 s');
});
