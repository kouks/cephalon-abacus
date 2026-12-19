import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { fiveFights, threeExpected } from '@/testing/comparedFights';
import { groupFights } from '@/testing/comparedGroup';

import { endLabelsOf, healthOf, killsOf, timeTicksOf } from './fightRows';

const [a] = fiveFights;

describe('healthOf', () => {
  it('tops the plot at the health the enemy starts with, and says where each line ends', () => {
    const { lines, most, label } = healthOf(fiveFights, true);
    expect(most).toBe(must(a?.run, 'A fought').timeline.layers.health[0]?.value);
    expect(lines.map(({ end }) => end.value > 0)).toEqual([false, false, false, true, true]);
    expect(label).toMatch(
      /^The enemy’s health over each build’s median run: A kills at [\d.]+ s, /,
    );
    expect(label).toMatch(/E leaves it [\d,]+ health after 30 s\.$/);
  });

  it('says each build’s fight in expected value', () => {
    expect(healthOf(threeExpected, false).label).toMatch(/over each build’s fight: A kills at/);
  });
});

it('draws a battle group’s health as every enemy’s added up, not the target’s (ABA-577)', () => {
  const { most, lines } = healthOf(groupFights, true);
  const { group, layers } = must(groupFights[1]?.run, 'B fought').timeline;
  const { left } = must(group, 'It fought a group');
  expect(most).toBe(left[0]?.value);
  expect(most).toBeGreaterThan(must(layers.health[0], 'It has health').value);
  expect(lines[1]?.end).toEqual({ t: 15, value: left.at(-1)?.value });
});

describe('endLabelsOf', () => {
  const axes = { end: 30, most: 1000 };
  const line = (letter: string, t: number, value = 0) => ({
    id: letter,
    letter,
    end: { t, value },
  });

  it('gives ends too near to tell apart one letter', () => {
    const labels = endLabelsOf([line('A', 10), line('B', 20), line('C', 10.5)], axes);
    expect(labels.map(({ text }) => text)).toEqual(['A · C', 'B']);
  });

  it('keeps apart ends at one time but far apart in health', () => {
    const labels = endLabelsOf([line('A', 30, 0), line('B', 30, 500)], axes);
    expect(labels.map(({ text }) => text)).toEqual(['A', 'B']);
  });
});

describe('killsOf', () => {
  it('spans the middle 80% of the runs, the bead at the median, and none for those that never kill', () => {
    const { marks, label } = killsOf(fiveFights, 30);
    const { p10, median, p90 } = must(a?.spread, 'A ran').timeToKill;
    expect(marks[0]).toMatchObject({ rod: { from: p10, until: p90 }, bead: median });
    expect(marks[3]).not.toHaveProperty('rod');
    expect(label).toMatch(
      /^Time to kill over 20 runs\. A: median [\d.]+ s, most runs [\d.]+ s to [\d.]+ s\. /,
    );
    expect(label).toMatch(/D: none killed\. E: none killed\.$/);
  });

  it('runs the rod to the end where the slowest runs didn’t kill', () => {
    const spread = must(a?.spread, 'A ran');
    const some = { ...must(a, 'A'), spread: { ...spread, timeToKill: { p10: 12, median: 25 } } };
    const [mark] = killsOf([some], 30).marks;
    expect(mark).toMatchObject({ rod: { from: 12, until: 30 }, bead: 25 });
    expect(mark?.words).toBe('A: median 25 s, most runs 12 s to past 30 s');
  });

  it('puts a bead alone at each fight’s time in expected value', () => {
    const { marks, label } = killsOf(threeExpected, 30);
    expect(marks.map(({ rod }) => rod)).toEqual([undefined, undefined, undefined]);
    expect(marks.every(({ bead }) => bead !== undefined)).toBe(true);
    expect(label).toMatch(/^Time to kill\. A: [\d.]+ s\. B: /);
  });
});

it('ticks the time axis every quarter of the fight', () => {
  expect(timeTicksOf(20).map(({ label }) => label)).toEqual(['0 s', '5 s', '10 s', '15 s', '20 s']);
});
