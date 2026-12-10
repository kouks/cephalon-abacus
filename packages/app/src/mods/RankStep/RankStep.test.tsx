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

it('keeps both at either end, the one at the end disabled and saying why', async () => {
  const onChange = vi.fn();
  const { rerender } = render(<RankStep name="Serration" rank={10} max={10} onChange={onChange} />);
  const raise = screen.getByRole('button', { name: "Raise Serration's rank: at max rank" });
  expect(raise.hasAttribute('disabled')).toBe(true);
  await userEvent.click(raise);
  expect(onChange).not.toHaveBeenCalled();
  rerender(<RankStep name="Serration" rank={0} max={10} onChange={onChange} />);
  const lower = screen.getByRole('button', { name: "Lower Serration's rank: at rank 0" });
  expect(lower.hasAttribute('disabled')).toBe(true);
  expect(screen.getByRole('button', { name: "Raise Serration's rank" })).toBeTruthy();
});
