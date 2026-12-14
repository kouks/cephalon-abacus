import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { GUN_WORDS } from '@/format/attackWords';
import { dealtTableOf } from '@/sample/dealt';
import { library } from '@/testing/library';
import { felarxMedianRun } from '@/testing/runs';

import { DealtTable } from './DealtTable';

const tableOf = (split: 'source' | 'tier') => {
  const { first, rows, total } = dealtTableOf(felarxMedianRun, library, {
    split,
    words: GUN_WORDS,
  });
  return (
    <DealtTable
      label="What it dealt"
      first={first}
      rows={rows}
      total={total}
      defaultExpanded={['direct']}
    />
  );
};

const rowNames = () => screen.getAllByRole('rowheader').map((header) => header.textContent);

describe('DealtTable', () => {
  it('opens direct hits to their damage types, and shuts them by their button', async () => {
    render(tableOf('source'));
    const direct = screen.getByRole('button', { name: 'Direct hits' });
    expect(direct.getAttribute('aria-expanded')).toBe('true');
    expect(rowNames()).toContain('Impact');
    await userEvent.click(direct);
    expect(direct.getAttribute('aria-expanded')).toBe('false');
    expect(rowNames()).not.toContain('Impact');
  });

  it('opens a status’s ticks by keyboard', async () => {
    render(tableOf('source'));
    const bleed = screen.getByRole('button', { name: /Bleed ticks/ });
    expect(rowNames().some((name) => name.startsWith('At '))).toBe(false);
    bleed.focus();
    await userEvent.keyboard('{Enter}');
    expect(rowNames().some((name) => name.startsWith('At '))).toBe(true);
  });

  it('totals the window, its share all of it', () => {
    render(tableOf('tier'));
    const total = must(
      screen.getByRole('rowheader', { name: 'Total' }).closest('tr'),
      'No total row',
    );
    expect(within(total).queryByText('100%')).not.toBeNull();
    expect(screen.queryByRole('columnheader', { name: 'Crit tier' })).not.toBeNull();
  });
});
