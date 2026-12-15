import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { SegmentedControl } from './SegmentedControl';

const OPTIONS = [
  { id: 'body', label: 'Body' },
  { id: 'head', label: 'Head' },
];

it('moves between segments with the arrow keys and picks one with Space', async () => {
  const handleChange = vi.fn();
  render(
    <SegmentedControl label="Hit zone" options={OPTIONS} value="body" onChange={handleChange} />,
  );
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Body' }));
  await userEvent.keyboard('{ArrowRight}');
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Head' }));
  await userEvent.keyboard(' ');
  expect(handleChange).toHaveBeenCalledWith('head');
});

it('moves down a vertical list with the arrow keys', async () => {
  render(
    <SegmentedControl
      label="Hit zone"
      options={OPTIONS}
      value="body"
      onChange={vi.fn()}
      orientation="vertical"
    />,
  );
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Head' }));
});

it('names its reason when disabled', () => {
  render(
    <SegmentedControl
      label="Hit zone"
      options={OPTIONS}
      value="body"
      onChange={vi.fn()}
      disabledReason="This enemy has no head"
    />,
  );
  const group = screen.getByRole('radiogroup', { name: 'Hit zone' });
  expect(group.getAttribute('aria-describedby')).toBe(
    screen.getByText('This enemy has no head').id,
  );
});

it('chooses none by pressing the chosen segment again, where it clears', async () => {
  const handleClear = vi.fn();
  render(
    <SegmentedControl
      label="Hit zone"
      options={OPTIONS}
      value="body"
      onChange={vi.fn()}
      onClear={handleClear}
    />,
  );
  await userEvent.tab();
  await userEvent.keyboard(' ');
  expect(handleClear).toHaveBeenCalledOnce();
});

it('names each card by its label and detail, and moves between cards with the arrow keys', async () => {
  const handleChange = vi.fn();
  const cards = [
    { id: 'fastest', label: 'Most damage', detail: 'Run 112 · 3,718 DPS' },
    { id: 'median', label: 'Median', detail: 'Run 57 · 3,363 DPS' },
  ];
  render(
    <SegmentedControl
      label="Run to analyze"
      options={cards}
      value="median"
      onChange={handleChange}
      variant="cards"
    />,
  );
  expect(screen.getByRole('radio', { checked: true }).getAttribute('aria-label')).toBe(
    'Median, Run 57 · 3,363 DPS',
  );
  await userEvent.tab();
  await userEvent.keyboard('{ArrowLeft} ');
  expect(handleChange).toHaveBeenCalledWith('fastest');
});

it('keeps the card pressed after focus was outside, not the one focused last (ABA-419)', async () => {
  const handleChange = vi.fn();
  render(
    <>
      <SegmentedControl
        label="Pellets"
        options={[...OPTIONS, { id: 'tail', label: 'Tail' }]}
        value="body"
        onChange={handleChange}
        variant="cards"
      />
      <button type="button">Elsewhere</button>
    </>,
  );
  await userEvent.click(screen.getByRole('radio', { name: 'Head' }));
  await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));
  await userEvent.click(screen.getByRole('radio', { name: 'Tail' }));
  expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Tail' }));
  expect(handleChange).toHaveBeenLastCalledWith('tail');
});
