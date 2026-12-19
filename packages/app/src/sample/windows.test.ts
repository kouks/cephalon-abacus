import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { felarx } from '@/testing/fight';
import { groupMedianRun } from '@/testing/groupRuns';
import { library } from '@/testing/library';

import { inSteps } from './dealtIn';
import { eventsOf } from './events';
import { stretchesOf } from './foes';
import { WHOLE_RUN, windowOf, windowsOf, windowWordsOf } from './windows';

const { fight } = felarx;

describe('the windows a run offers', () => {
  it('starts with the whole run, then each Incarnon form', () => {
    const windows = windowsOf(fight, library);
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
    const magazines = windowsOf(reloading, library).filter(({ id }) => id.startsWith('magazine'));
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
    const magazines = windowsOf(casting, library).filter(({ id }) => id.startsWith('magazine'));
    expect(magazines.map(({ range }) => [range?.from, range?.until])).toEqual([
      [0, 2],
      [2, 10],
    ]);
  });

  it('adds a dragged window that is none of them, and finds the one a range is', () => {
    const dragged = { from: 1, until: 2.5 };
    const windows = windowsOf(fight, library, dragged);
    expect(windows.at(-1)).toEqual({ id: 'dragged', label: '1 to 2.5 s', range: dragged });
    expect(windowOf(windows, dragged).id).toBe('dragged');
    expect(windowOf(windows, undefined)).toBe(WHOLE_RUN);
  });

  it('lists a group’s targets under their magazines, each by its name and stretch (ABA-599)', () => {
    const group = must(groupMedianRun.timeline.group, 'It fought a group');
    const windows = windowsOf(groupMedianRun, library);
    const targets = windows.filter(({ section }) => section === 'Targets');
    const stretches = stretchesOf(group, groupMedianRun.lasted);
    expect(targets.map(({ foe }) => foe?.index)).toEqual(stretches.map(({ enemy }) => enemy));
    // One ends where the next starts, and has the shot that killed it, in the step it landed in.
    targets.forEach(({ range, foe }, index) => {
      const { diedAt } = must(group.enemies[foe?.index ?? -1], 'It is one of the group');
      expect(range?.from).toBe(targets[index - 1]?.range?.until ?? 0);
      if (diedAt !== undefined) expect(inSteps(diedAt, must(range, ''), groupMedianRun)).toBe(true);
    });
    expect(targets[0]?.label).toBe(targets[0]?.foe?.name);
    expect(targets[0]?.detail).toMatch(/^[\d.]+ to [\d.]+ s$/);
    expect(windows[0]).toEqual({ ...WHOLE_RUN, detail: '10 s' });
    expect(new Set(windows.map(({ section }) => section))).toEqual(
      new Set([undefined, 'Magazines', 'Incarnon form', 'Targets']),
    );
    expect(windowsOf(fight, library).every(({ section }) => section === undefined)).toBe(true);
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
