import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { RankStep } from './RankStep';

it('lowers and raises the rank by one, out of the Tab order', async () => {
  const onChange = vi.fn();
  render(<RankStep name="Serration" rank={7} max={10} onChange={onChange} />);
  await userEvent.click(screen.getByRole('button', { name: "Raise Serration's rank" }));
  expect(onChange).toHaveBeenLastCalledWith(8);
  await userEvent.click(screen.getByRole('button', { name: "Lower Serration's rank" }));
  expect(onChange).toHaveBeenLastCalledWith(6);
  await userEvent.tab();
  expect(document.activeElement).toBe(document.body);
});

it('offers no raise at its max', () => {
  render(<RankStep name="Serration" rank={10} max={10} onChange={vi.fn()} />);
  expect(screen.queryByRole('button', { name: "Raise Serration's rank" })).toBeNull();
});
