import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { damageCell, type TableColumn, textCell } from '../table';
import { FightTable } from './FightTable';

const COLUMNS: readonly TableColumn[] = [
  { id: 'instance', label: 'Instance', isRowHeader: true },
  { id: 'damage', label: 'Damage', isNumeric: true },
];

const ROWS = [
  { id: 'a', cells: { instance: textCell('Shot 1'), damage: damageCell(900) } },
  { id: 'b', cells: { instance: textCell('Shot 2'), damage: damageCell(1200) } },
  { id: 'c', cells: { instance: textCell('Bleed pulse'), damage: damageCell(40) } },
];

const instances = () => screen.getAllByRole('rowheader').map(({ textContent }) => textContent);

it('sorts by a column from the keyboard, each way', async () => {
  render(<FightTable label="Hits" columns={COLUMNS} rows={ROWS} />);
  expect(instances()).toEqual(['Bleed pulse', 'Shot 1', 'Shot 2']);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowUp}{ArrowRight}');
  expect(document.activeElement).toBe(screen.getByRole('columnheader', { name: /Damage/ }));
  await userEvent.keyboard('{Enter}');
  expect(instances()).toEqual(['Bleed pulse', 'Shot 1', 'Shot 2']);
  expect(screen.getByRole('columnheader', { name: /Damage/ }).getAttribute('aria-sort')).toBe(
    'ascending',
  );
  await userEvent.keyboard('{Enter}');
  expect(instances()).toEqual(['Shot 2', 'Shot 1', 'Bleed pulse']);
});

it('picks a row by the arrow keys', async () => {
  const handleSelect = vi.fn<(id: string) => void>();
  render(<FightTable label="Hits" columns={COLUMNS} rows={ROWS} onSelect={handleSelect} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}');
  expect(handleSelect).toHaveBeenLastCalledWith('a');
  const row = screen.getAllByRole('row')[2];
  expect(row && within(row).getByRole('rowheader').textContent).toBe('Shot 1');
});
