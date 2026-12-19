import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { KillMarks } from './KillMarks';
import type { Kill } from '../events';

const killOf = (name: string, t: number, count = 1): Kill => ({
  ...{ id: name, t, role: 'fodder', isHollow: false, count },
  tip: {
    title: `Killed at ${String(t)} s`,
    heading: name,
    rows: [{ key: 'by', label: 'By', value: 'A hit' }],
    notes: [],
  },
});

const KILLS = [killOf('Lancer 1', 2), killOf('Lancer 2', 5, 3), killOf('Lancer 3', 9)];

const told = () => {
  const slider = screen.getByRole('slider', { name: 'Kills' });
  return document.getElementById(slider.getAttribute('aria-describedby') ?? '')?.textContent;
};

afterEach(() => {
  vi.restoreAllMocks();
});

it('is one Tab stop, its arrows moving between kills, each told in words and in its tooltip', async () => {
  render(<KillMarks kills={KILLS} end={10} />);
  expect(screen.queryByText('Lancer 1')).toBeNull();
  await userEvent.tab();
  expect(told()).toBe('Killed at 2 s, Lancer 1, By: A hit');
  expect(screen.getByText('Lancer 1')).toBeTruthy();
  await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
  expect(told()).toBe('Killed at 9 s, Lancer 3, By: A hit');
  await userEvent.tab();
  expect(document.activeElement).toBe(document.body);
  expect(screen.queryByText('Lancer 3')).toBeNull();
});

it('tells the kill under the pointer, and none where it is near none', () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 0, width: 1000 }),
  );
  render(<KillMarks kills={KILLS} end={10} />);
  const lane = must(screen.getByText('+2').parentElement?.parentElement, 'Its lane');
  fireEvent.pointerMove(lane, { clientX: 505 });
  expect(screen.getByText('Lancer 2')).toBeTruthy();
  fireEvent.pointerMove(lane, { clientX: 600 });
  expect(screen.queryByText('Lancer 2')).toBeNull();
});

it('has the kills of its window alone, and no stop where it has none', () => {
  const { rerender } = render(<KillMarks kills={KILLS} start={4} end={6} />);
  expect(told()).toBe('Killed at 5 s, Lancer 2, By: A hit');
  rerender(<KillMarks kills={KILLS} start={6} end={8} />);
  expect(screen.queryByRole('slider')).toBeNull();
});
