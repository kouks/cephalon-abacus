import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Range } from '../time';
import { RangeSelection } from './RangeSelection';

const renderRange = (range?: Range) => {
  const handleChange = vi.fn<(range: Range | undefined) => void>();
  const { container } = render(
    <RangeSelection label="Time range" end={10} {...(range && { range })} onChange={handleChange}>
      <span>Graph</span>
    </RangeSelection>,
  );
  return { handleChange, area: container.firstElementChild as HTMLElement };
};

it('moves each edge by the arrow keys', async () => {
  const { handleChange } = renderRange({ from: 2, until: 5 });
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('slider', { name: /^Start/ }));
  await userEvent.keyboard('{ArrowRight}');
  expect(handleChange).toHaveBeenLastCalledWith({ from: 2.1, until: 5 });
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('slider', { name: /^End/ }));
  await userEvent.keyboard('{End}');
  expect(handleChange).toHaveBeenLastCalledWith({ from: 2, until: 10 });
});

it('takes the whole fight as no range', async () => {
  const { handleChange } = renderRange({ from: 0.1, until: 10 });
  await userEvent.tab();
  await userEvent.keyboard('{Home}');
  expect(handleChange).toHaveBeenLastCalledWith(undefined);
});

it('picks the stretch a drag crosses, either way, and not a click', () => {
  const { handleChange, area } = renderRange();
  area.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, width: 100 });
  area.setPointerCapture = vi.fn();
  fireEvent.pointerDown(area, { clientX: 60, button: 0, pointerId: 1 });
  fireEvent.pointerMove(area, { clientX: 60.5 });
  expect(handleChange).not.toHaveBeenCalled();
  fireEvent.pointerMove(area, { clientX: 30 });
  fireEvent.pointerUp(area);
  expect(handleChange).toHaveBeenLastCalledWith({ from: 3, until: 6 });
  fireEvent.pointerMove(area, { clientX: 90 });
  expect(handleChange).toHaveBeenCalledTimes(1);
});

it('leaves its edges to the keyboard elsewhere where it has none, and still picks by a drag', () => {
  const handleChange = vi.fn<(range: Range | undefined) => void>();
  const { container } = render(
    <RangeSelection label="Time range" end={10} hasEdges={false} onChange={handleChange}>
      <span>Graph</span>
    </RangeSelection>,
  );
  expect(screen.queryByRole('slider')).toBeNull();
  const area = container.firstElementChild as HTMLElement;
  area.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, width: 100 });
  area.setPointerCapture = vi.fn();
  fireEvent.pointerDown(area, { clientX: 20, button: 0, pointerId: 1 });
  fireEvent.pointerMove(area, { clientX: 50 });
  expect(handleChange).toHaveBeenLastCalledWith({ from: 2, until: 5 });
});

it('moves one edge alone by dragging its handle', async () => {
  const { handleChange } = renderRange({ from: 2, until: 5 });
  // The input sits in a visually hidden box, in the handle.
  const handle = must(
    screen.getByRole('slider', { name: /^End/ }).parentElement?.parentElement,
    'the end handle',
  );
  const track = must(handle.parentElement, 'the track');
  track.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, width: 100, height: 40 });
  await userEvent.pointer([
    { keys: '[MouseLeft>]', target: handle, coords: { pageX: 50 } },
    { target: handle, coords: { pageX: 80 } },
    { keys: '[/MouseLeft]', target: handle, coords: { pageX: 80 } },
  ]);
  expect(handleChange).toHaveBeenLastCalledWith({ from: 2, until: 8 });
});
