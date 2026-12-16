import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import type { Range } from '../time';
import { RangeSelection } from './RangeSelection';

const renderRange = (range?: Range, end = 10) => {
  const handleChange = vi.fn<(range: Range | undefined) => void>();
  const { container } = render(
    <RangeSelection label="Time range" end={end} {...(range && { range })} onChange={handleChange}>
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

it('keeps the end on a fight that ends between two steps, where the slider stops short', async () => {
  const { handleChange } = renderRange(undefined, 4.67);
  const end = screen.getByRole('slider', { name: /^End/ });
  expect(end.parentElement?.parentElement?.style.left).toBe('100%');
  await userEvent.tab();
  await userEvent.keyboard('{ArrowRight}');
  expect(handleChange).toHaveBeenLastCalledWith({ from: 0.1, until: 4.67 });
});

it('takes the end back on a fight that ends between two steps', async () => {
  const { handleChange } = renderRange({ from: 1, until: 3 }, 4.67);
  await userEvent.tab();
  await userEvent.tab();
  await userEvent.keyboard('{End}');
  expect(handleChange).toHaveBeenLastCalledWith({ from: 1, until: 4.67 });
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

/** A window of 2 s to 4 s over a plot 100px wide and 10 s long: a second is 10px. */
const grabbed = () => {
  const rendered = renderRange({ from: 2, until: 4 });
  rendered.area.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, width: 100 });
  rendered.area.setPointerCapture = vi.fn();
  return rendered;
};

it('moves the window by a drag inside it, its length kept (ABA-475)', () => {
  const { handleChange, area } = grabbed();
  fireEvent.pointerDown(area, { clientX: 30, button: 0, pointerId: 1 });
  expect(area.style.cursor).toBe('grabbing');
  fireEvent.pointerMove(area, { clientX: 55 });
  expect(handleChange).toHaveBeenLastCalledWith({ from: 4.5, until: 6.5 });
  fireEvent.pointerMove(area, { clientX: 21 });
  expect(handleChange).toHaveBeenLastCalledWith({ from: 1.1, until: 3.1 });
  fireEvent.pointerUp(area);
  // Dropped, the pointer is still over the window, ready to grab it again.
  expect(area.style.cursor).toBe('grab');
});

it('stops the window at the run’s start and end, without shrinking it', () => {
  const { handleChange, area } = grabbed();
  fireEvent.pointerDown(area, { clientX: 30, button: 0, pointerId: 1 });
  fireEvent.pointerMove(area, { clientX: 0 });
  expect(handleChange).toHaveBeenLastCalledWith({ from: 0, until: 2 });
  fireEvent.pointerMove(area, { clientX: 100 });
  expect(handleChange).toHaveBeenLastCalledWith({ from: 8, until: 10 });
});

it('shows a grab hand over the window, and still picks by a drag from outside it', () => {
  const { handleChange, area } = grabbed();
  fireEvent.pointerMove(area, { clientX: 30 });
  expect(area.style.cursor).toBe('grab');
  fireEvent.pointerMove(area, { clientX: 70 });
  expect(area.style.cursor).toBe('');
  fireEvent.pointerDown(area, { clientX: 70, button: 0, pointerId: 1 });
  fireEvent.pointerMove(area, { clientX: 90 });
  expect(handleChange).toHaveBeenLastCalledWith({ from: 7, until: 9 });
});
