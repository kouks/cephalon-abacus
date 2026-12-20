import { describe, expect, it } from 'vitest';

import { GUN_WORDS } from '@/format/attackWords';
import { formatDamage, formatSeconds } from '@/format/numbers';
import { fightOf, penanceFight, resupplyFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun as fight } from '@/testing/runs';

import { logKindsOf, logOf } from './eventLog';
import { dealtBy, shotsOf } from './shots';

const context = { fight, library, words: GUN_WORDS };
const { rows } = logOf(context);
const ofKind = (kind: string) => rows.filter((row) => row.kind === kind);

describe('the run’s events', () => {
  it('lists every shot, numbered from the run’s first, with its damage and pellets', () => {
    const shots = shotsOf(fight.trace);
    expect(ofKind('shots').map(({ label }) => label)).toEqual(
      shots.map(({ number }) => `Shot ${String(number)}`),
    );
    const [first] = shots;
    const row = ofKind('shots')[0];
    expect(row?.damage).toBe(
      formatDamage(first?.hits.reduce((sum, hit) => sum + dealtBy(hit), 0) ?? 0),
    );
    expect(row?.children).toHaveLength(first?.hits.length ?? 0);
    expect(row?.what).toMatch(/^\d+ white( · \d+ yellow)?$/);
  });

  it('keeps time order, a reload’s end before the shot it lets fire', () => {
    expect(rows.every(({ t }, index) => t >= (rows[index - 1]?.t ?? 0))).toBe(true);
    const index = rows.findIndex(({ label }) => label === 'Reload ends');
    const [end, next] = [rows[index], rows[index + 1]];
    expect(next?.label).toMatch(/^Shot /);
    expect(end?.what).toMatch(/^Magazine 2 loaded, \d+ shots$/);
  });

  it('says where a stack that ran out came from, and the stacks after', () => {
    const ending = ofKind('statuses')[0];
    expect(ending?.what).toMatch(/^From shot \d+, pellets? \d+/);
    expect(ending?.stacks).toHaveLength(1);
    expect(ending?.stacks[0]).toMatch(/^\w+ \d+ → \d+$/);
  });

  it('says what earned a buff, and for how long', () => {
    const earned = ofKind('buffs');
    const first = fight.timeline.earned[0];
    expect(earned[0]?.what).toBe(
      `A kill: ${formatSeconds((first?.until ?? 0) - (first?.t ?? 0))} more`,
    );
    expect(earned.some(({ label }) => label.endsWith('refreshed'))).toBe(true);
  });

  it('keeps to the window', () => {
    const window = { from: 5, until: 8 };
    const inWindow = logOf(context, window).rows;
    expect(inWindow.length).toBeGreaterThan(0);
    expect(inWindow.every(({ t }) => t >= 5 && t < 8)).toBe(true);
  });

  it('counts each kind, each DoT’s ticks one of their own', () => {
    const kinds = logKindsOf(context, rows);
    expect(kinds.map(({ id }) => id)).toEqual([
      'shots',
      'statuses',
      'buffs',
      'weapon',
      'ticks:bleed',
    ]);
    expect(kinds.reduce((sum, { count }) => sum + count, 0)).toBe(rows.length);
  });

  it('lists each cast, the one in place of a reload with the magazine it loaded (ABA-390)', () => {
    const casting = { fight: fightOf(resupplyFight).fight, library, words: GUN_WORDS };
    const log = logOf(casting);
    expect(
      log.rows.filter(({ kind }) => kind === 'casts').map(({ label, what }) => [label, what]),
    ).toEqual([
      [
        'Resupply cast',
        expect.stringMatching(/^In place of a reload, Magazine 2 loaded, \d+ shots$/),
      ],
      ['Ability cast', 'At the cast rate'],
    ]);
    expect(log.rows.some(({ label }) => label.startsWith('Reload'))).toBe(false);
    expect(logKindsOf(casting, log.rows).map(({ id }) => id)).toContain('casts');
  });

  it('names each refill of the magazine by what brought it (ABA-559)', () => {
    const { fight: refilled } = fightOf(penanceFight);
    const named = logOf({ fight: refilled, library, words: GUN_WORDS }).rows.filter(
      ({ label }) => label === 'Exact Penance',
    );
    expect(named.length).toBeGreaterThan(0);
    expect(new Set(named.map(({ what }) => what))).toEqual(new Set(['Refills the magazine']));
  });

  it('puts the stack lives of one moment in one row in expected value', () => {
    const expected = logOf({ fight: felarxExpected, library, words: GUN_WORDS }).rows.filter(
      ({ kind }) => kind === 'statuses',
    );
    expect(expected.length).toBeLessThan(felarxExpected.timeline.stacks.length);
    expect(expected[0]?.what).toMatch(/ · [\d.]+ of a stack$/);
  });
});
