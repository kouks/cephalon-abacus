import { describe, expect, it } from 'vitest';

import { felarx } from '@/testing/fight';

import { eventsOf } from './events';
import { WHOLE_RUN, windowOf, windowsOf, windowWordsOf } from './windows';

const { fight } = felarx;

describe('the windows a run offers', () => {
  it('starts with the whole run, then each Incarnon form', () => {
    const windows = windowsOf(fight);
    const form = eventsOf(fight).find(({ kind, until }) => kind === 'incarnon' && until);
    expect(windows[0]).toBe(WHOLE_RUN);
    expect(windows.find(({ id }) => id === 'form-1')).toEqual({
      id: 'form-1',
      label: 'Incarnon form 1',
      range: { from: form?.t, until: form?.until },
    });
  });

  it('has a magazine for each stretch between reloads', () => {
    const reloads = [
      { kind: 'reload' as const, t: 2, until: 3.5 },
      { kind: 'reload' as const, t: 6, until: 7.5 },
    ];
    const reloading = { ...fight, timeline: { ...fight.timeline, events: reloads }, lasted: 10 };
    const magazines = windowsOf(reloading).filter(({ id }) => id.startsWith('magazine'));
    expect(magazines.map(({ label, range }) => [label, range?.from, range?.until])).toEqual([
      ['Magazine 1', 0, 2],
      ['Magazine 2', 3.5, 6],
      ['Magazine 3', 7.5, 10],
    ]);
  });

  it('starts a magazine at a cast in place of a reload, and none at the cast rate (ABA-390)', () => {
    const casts = [
      { kind: 'cast' as const, t: 2, source: { id: 'resupply', name: 'Resupply' } },
      { kind: 'cast' as const, t: 4 },
    ];
    const casting = { ...fight, timeline: { ...fight.timeline, events: casts }, lasted: 10 };
    const magazines = windowsOf(casting).filter(({ id }) => id.startsWith('magazine'));
    expect(magazines.map(({ range }) => [range?.from, range?.until])).toEqual([
      [0, 2],
      [2, 10],
    ]);
  });

  it('adds a dragged window that is none of them, and finds the one a range is', () => {
    const dragged = { from: 1, until: 2.5 };
    const windows = windowsOf(fight, dragged);
    expect(windows.at(-1)).toEqual({ id: 'dragged', label: '1 to 2.5 s', range: dragged });
    expect(windowOf(windows, dragged).id).toBe('dragged');
    expect(windowOf(windows, undefined)).toBe(WHOLE_RUN);
  });

  it('says a window’s length, damage and DPS, and the whole run’s damage and DPS', () => {
    expect(windowWordsOf(fight, { from: 1, until: 3 }).map(({ unit }) => unit)).toEqual([
      's',
      'damage',
      'DPS',
    ]);
    expect(windowWordsOf(fight, undefined).map(({ unit }) => unit)).toEqual(['damage', 'DPS']);
  });
});
