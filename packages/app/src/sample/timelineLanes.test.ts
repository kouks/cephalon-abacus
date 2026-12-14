import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { formatSeconds } from '@/format/numbers';
import { felarx, fightOf, resupplyFight } from '@/testing/fight';
import { library } from '@/testing/library';
import { felarxExpected, felarxMedianRun } from '@/testing/runs';

import { readingAt } from './reading';
import { shotsOf } from './shots';
import { DEFAULT_GROUPS, lanesOf, rowsShown, shownLanes } from './timelineLanes';

const fight = felarxMedianRun;
const lanes = lanesOf(fight, library, { weapon: 'Felarx' });
const reading = (t: number) => readingAt(shownLanes(lanes, DEFAULT_GROUPS), t);
const rowOf = (t: number, key: string) =>
  reading(t)
    .sections.flatMap(({ rows }) => rows)
    .find((row) => row.key === key);

describe('the timeline’s lanes', () => {
  it('puts every shot in one magazine, between the reloads', () => {
    const shots = lanes.weapon.magazines.flatMap((magazine) => magazine.shots);
    expect(shots).toHaveLength(shotsOf(fight.trace).length);
    expect(lanes.weapon.magazines).toHaveLength(lanes.weapon.reloads.length + 1);
    expect(lanes.weapon.words).toBe(
      `${String(shots.length)} shots in ${String(lanes.weapon.magazines.length)} magazines, a tick each`,
    );
  });

  it('notches a buff only where it was up already', () => {
    for (const { spans, notches } of lanes.buffs) {
      for (const t of notches) {
        expect(spans.some((span) => span.share > 0 && span.t < t && span.until >= t)).toBe(true);
      }
    }
  });

  it('counts a status’s procs in the window alone', () => {
    const [first] = lanes.debuffs;
    const lives = fight.timeline.stacks.filter(({ status }) => status === first?.key);
    const window = { from: 0, until: fight.lasted / 2 };
    const half = lanesOf(fight, library, { weapon: 'Felarx', window }).debuffs[0];
    const procs = lives.filter(({ t }) => t < window.until).length;
    expect(half?.detail).toMatch(new RegExp(`^${String(procs)} procs? · average`));
  });

  it('counts the rows of the groups on', () => {
    expect(rowsShown(lanes, DEFAULT_GROUPS)).toBe(1 + lanes.buffs.length + lanes.debuffs.length);
    expect(rowsShown(lanes, ['layers'])).toBe(lanes.layers.length);
  });
});

describe('the reading at a moment', () => {
  it('says how long a reload has left', () => {
    const reload = lanes.weapon.reloads[0];
    expect(reload).toBeDefined();
    const t = (reload?.t ?? 0) + 1;
    expect(rowOf(t, 'weapon')?.value).toBe(
      `reloading, ${formatSeconds((reload?.until ?? 0) - t)} left`,
    );
  });

  it('counts the shots fired in the magazine, and the Incarnon form', () => {
    const [form] = lanes.weapon.forms;
    const magazine = lanes.weapon.magazines.at(-1);
    const t = magazine?.shots[1] ?? 0;
    expect(form?.t).toBeLessThan(t);
    expect(rowOf(t, 'weapon')?.value).toBe(
      `magazine ${String(lanes.weapon.magazines.length)}, 2 shots fired, Incarnon form`,
    );
  });

  it('reads a buff’s stacks at its steps', () => {
    const buff = must(lanes.buffs[0], 'Felarx earns Galvanized stacks');
    const step = must(
      buff.steps.find(({ value }) => value === 2),
      'it gets to 2 stacks',
    );
    expect(rowOf(step.t, buff.key)?.value).toBe('2 stacks');
  });

  it('reads none of a status before its first stack', () => {
    const firstOf = ({ steps }: (typeof lanes.debuffs)[number]) =>
      steps.find(({ value }) => value > 0)?.t ?? 0;
    const status = must(
      lanes.debuffs.find((lane) => firstOf(lane) > 0),
      'a status lands after the start',
    );
    expect(rowOf(firstOf(status) - 0.01, status.key)?.value).toBe('0 stacks');
  });

  it('reads shares of stacks in expected value, and leaves out the groups off', () => {
    const expected = lanesOf(felarxExpected, library, { weapon: 'Felarx' });
    const sections = readingAt(
      shownLanes(expected, ['debuffs']),
      felarxExpected.lasted / 2,
    ).sections;
    expect(sections.map(({ id }) => id)).toEqual(['debuffs']);
    expect(sections[0]?.rows.some(({ value }) => /\.\d stacks$/.test(value))).toBe(true);
  });

  it('names the cast that loaded a magazine, in place of a reload (ABA-390)', () => {
    const casting = lanesOf(fightOf(resupplyFight).fight, library, { weapon: 'Felarx' });
    const magazine = must(casting.weapon.magazines[1], 'A second magazine');
    const [weapon] = readingAt(shownLanes(casting, DEFAULT_GROUPS), magazine.t + 0.01).sections;
    expect(weapon?.rows[0]?.value).toMatch(/^magazine 2 from a Resupply cast, \d+ shots? fired/);
    expect(casting.weapon.reloads).toEqual([]);
  });

  it('says a lane of one magazine has no reloads', () => {
    expect(lanesOf(felarx.fight, library, { weapon: 'Felarx' }).weapon.words).toBe(
      `${String(shotsOf(felarx.fight.trace).length)} shots, a tick each`,
    );
  });
});
