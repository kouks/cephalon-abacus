import { render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { groupColumns } from '@/testing/comparedGroup';
import { sixCompared } from '@/testing/comparison';

import { CompareSheet, type CompareSheetProps } from './CompareSheet';

const three = sixCompared.slice(0, 3);

const props = (overrides: Partial<CompareSheetProps> = {}): CompareSheetProps => ({
  builds: three,
  baseline: '1',
  onBaseline: vi.fn(),
  onOpen: vi.fn(),
  ...overrides,
});

const cellsOf = (row: string) =>
  within(screen.getByRole('row', { name: new RegExp(`^${row}`) })).getAllByRole('cell');

describe('CompareSheet', () => {
  it('heads a column for each build, whose name opens it', async () => {
    const onOpen = vi.fn();
    render(<CompareSheet {...props({ onOpen })} />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(3);
    await userEvent.click(screen.getByRole('button', { name: 'Open B · Felarx · Crit' }));
    expect(onOpen).toHaveBeenCalledWith('2');
  });

  it('sets each change against the baseline, which a head’s radio picks', async () => {
    const onBaseline = vi.fn();
    const { rerender } = render(<CompareSheet {...props({ onBaseline })} />);
    const [a, b] = cellsOf('DPS');
    expect(a?.textContent).not.toContain('%');
    expect(b?.textContent).toMatch(/\+\d.*% vs A · Felarx[\d,]+–[\d,]+$/);
    await userEvent.click(screen.getByRole('radio', { name: 'Baseline: B · Felarx · Crit' }));
    expect(onBaseline).toHaveBeenCalledWith('2');
    rerender(<CompareSheet {...props({ baseline: '2' })} />);
    expect(cellsOf('DPS')[0]?.textContent).toMatch(/-\d.*% vs B · Felarx · Crit[\d,]+–[\d,]+$/);
    expect(
      screen.getByRole<HTMLInputElement>('radio', { name: 'Baseline: B · Felarx · Crit' }).checked,
    ).toBe(true);
  });

  it('shows only the rows that differ, and counts the rest, until the switch is off', async () => {
    render(<CompareSheet {...props()} />);
    screen.getByText('The same on every build');
    expect(screen.queryByRole('rowheader', { name: 'Warframe' })).toBeNull();
    screen.getByText('What each adds to DPS · 3 on every build');
    screen.getByRole('rowheader', { name: 'Primed Ravage' });
    await userEvent.click(screen.getByRole('switch', { name: 'Only what differs' }));
    screen.getByRole('rowheader', { name: 'Warframe' });
    screen.getByRole('rowheader', { name: 'Galvanized Hell' });
    expect(screen.queryByText('The same on every build')).toBeNull();
  });

  it('folds a group to its heading', async () => {
    render(<CompareSheet {...props()} />);
    const mods = screen.getByRole('button', { name: 'Mods' });
    await userEvent.click(mods);
    expect(mods.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('rowheader', { name: 'Primed Ravage' })).toBeNull();
  });

  it('shows a dash for a build that never kills, and for one the engine failed on, its problem', () => {
    render(<CompareSheet {...props({ builds: sixCompared })} />);
    const kills = cellsOf('Time to kill');
    expect(kills[3]?.textContent).toMatch(/^—.*0% kill$/);
    expect(kills[5]?.textContent).toBe('—');
    screen.getByText('The engine failed');
  });

  it('compares the time to clear a battle group, and the time to kill each kind (ABA-577)', async () => {
    render(<CompareSheet {...props({ builds: groupColumns })} />);
    const [clears, lives] = cellsOf('Time to clear').map(({ textContent }) => textContent);
    expect(clears).toMatch(/^[\d.]+ s[\d.]+–[\d.]+ s · 100% cleared$/);
    // One cleared it and one didn't, so there is no change to say.
    expect(lives).toMatch(/^\d+ of 18 killed\d+–\d+ · None cleared in 15 s$/);
    const fold = screen.getByRole('button', { name: 'Time to kill by kind' });
    screen.getByText('The median, as the target');
    const names = ['Heavy Gunner Eximus', 'Bombard', 'Lancer'];
    const kinds = screen.getAllByRole('rowheader').map(({ textContent }) => textContent);
    expect(kinds.filter((name) => names.includes(name))).toEqual(names);
    expect(cellsOf('Lancer')[0]?.textContent).toMatch(/^[\d.]+ s$/);
    await userEvent.click(fold);
    expect(screen.queryByRole('rowheader', { name: 'Lancer' })).toBeNull();
  });
});
