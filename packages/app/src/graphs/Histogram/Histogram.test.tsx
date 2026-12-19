import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { Histogram } from './Histogram';

/** Bins of a second from 8 s: runs 0 and 4, none, 2, 3; 1 is last. */
const TIMES = [8, 12, 10, 11, 8.5];
const DPS = [500, 300, 400, 350, 480];

it('picks a bin’s run by keyboard, stepping over an empty bin', async () => {
  const handleSelect = vi.fn<(run: number) => void>();
  render(
    <Histogram
      label="Runs"
      values={TIMES}
      unit="seconds"
      bins={4}
      selected={4}
      onSelect={handleSelect}
    />,
  );
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('slider', { name: 'Runs' }));
  await userEvent.keyboard('{ArrowRight}');
  expect(handleSelect).toHaveBeenLastCalledWith(2);
});

it('marks the fastest tenth, the median and the slowest as the engine takes them', () => {
  render(
    <Histogram label="Runs" values={TIMES} unit="seconds" dps={DPS} bins={4} onSelect={vi.fn()} />,
  );
  const marked = (name: string) => screen.getByText(name).parentElement?.textContent;
  expect(marked('Fastest 10%')).toBe('Fastest 10%8 s or less500 DPS');
  expect(marked('Median')).toBe('Median10 s400 DPS');
  expect(marked('Slowest 10%')).toBe('Slowest 10%12 s or more300 DPS');
});

it('puts the most DPS first, the best tenth the most', async () => {
  const handleSelect = vi.fn<(run: number) => void>();
  render(
    <Histogram
      label="Runs"
      values={DPS}
      unit="dps"
      bins={4}
      selected={1}
      onSelect={handleSelect}
    />,
  );
  expect(screen.getByText('Top 10%').nextElementSibling?.textContent).toBe('500 DPS or more');
  expect(screen.getByText('Bottom 10%').nextElementSibling?.textContent).toBe('300 DPS or less');
  await userEvent.tab();
  await userEvent.keyboard('{Home}');
  expect(handleSelect).toHaveBeenLastCalledWith(0);
});

it('names the run picked over its bar', () => {
  render(
    <Histogram
      label="Runs"
      values={TIMES}
      unit="seconds"
      selected={2}
      selectedLabel="Run 3"
      onSelect={vi.fn()}
    />,
  );
  expect(screen.getByText('Run 3')).toBeTruthy();
});

it('sets runs with no value apart as one bar, the last, which picks one of them (ABA-598)', async () => {
  const handleRest = vi.fn();
  const handleSelect = vi.fn();
  const rest = { label: '4 not cleared', count: 4, onSelect: handleRest };
  const props = { label: 'Runs', values: TIMES, unit: 'seconds', onSelect: handleSelect } as const;
  const { rerender } = render(<Histogram {...props} rest={rest} />);
  expect(screen.getByText('4 not cleared')).toBeTruthy();
  await userEvent.tab();
  await userEvent.keyboard('{End}');
  expect(handleRest).toHaveBeenCalledOnce();
  expect(handleSelect).not.toHaveBeenCalled();
  rerender(<Histogram {...props} rest={{ ...rest, isSelected: true }} selectedLabel="Run 9" />);
  expect(screen.getByText('Run 9 · 4 not cleared')).toBeTruthy();
});
