import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import type { Bar } from '../series';
import { BarSeries } from './BarSeries';
import * as styles from './BarSeries.css';

const BARS: readonly Bar[] = [0, 1, 2].map((index) => ({
  id: `b${String(index)}`,
  t: index,
  until: index + 1,
  label: `Bar ${String(index)}`,
  segments: [{ key: 'white', value: index + 1, color: 'grey' }],
}));

const Picking = ({ onSelect }: { readonly onSelect: (id: string) => void }) => {
  const [selected, setSelected] = useState<string>();
  return (
    <BarSeries
      label="Damage"
      bars={BARS}
      end={3}
      {...(selected === undefined ? {} : { selected })}
      onSelect={(id) => {
        setSelected(id);
        onSelect(id);
      }}
    />
  );
};

it('is one Tab stop, its arrows moving between bars and describing the one picked', async () => {
  const handleSelect = vi.fn<(id: string) => void>();
  render(<Picking onSelect={handleSelect} />);
  await userEvent.tab();
  const slider = screen.getByRole('slider', { name: 'Damage' });
  expect(document.activeElement).toBe(slider);
  await userEvent.keyboard('{ArrowRight}{ArrowRight}');
  expect(handleSelect).toHaveBeenLastCalledWith('b2');
  const describedBy = slider.getAttribute('aria-describedby') ?? '';
  expect(document.getElementById(describedBy)?.textContent).toBe('Bar 2');
  await userEvent.keyboard('{ArrowLeft}');
  expect(handleSelect).toHaveBeenLastCalledWith('b1');
  await userEvent.tab();
  expect(document.activeElement).toBe(document.body);
});

it('picks the bar under a click', () => {
  const handleSelect = vi.fn<(id: string) => void>();
  const { container } = render(<Picking onSelect={handleSelect} />);
  const plot = container.firstElementChild as HTMLElement;
  plot.getBoundingClientRect = () => DOMRect.fromRect({ x: 100, width: 300 });
  fireEvent.pointerDown(plot, { clientX: 290 });
  expect(handleSelect).toHaveBeenLastCalledWith('b1');
});

it('draws each bar against the tallest', () => {
  const { container } = render(<BarSeries label="Damage" bars={BARS} end={3} onSelect={vi.fn()} />);
  const heights = [...container.querySelectorAll<HTMLElement>(`.${styles.bar}`)].map(
    ({ style }) => style.height,
  );
  expect(heights).toEqual(['33.3333%', '66.6667%', '100%']);
});
