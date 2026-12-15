import { describe, expect, it } from 'vitest';

import { must } from '@abacus/data/assert';

import { type Build, type Builds, duplicateBuild, DEFAULT_BUILDS, removeBuild } from './builds';
import {
  baselineOf,
  canToggle,
  comparedOf,
  keptCompared,
  withBaseline,
  withCompared,
} from './compared';

const buildOf = (id: string): Build => ({
  ...must(DEFAULT_BUILDS.builds[0], 'a default build'),
  id,
});

/** State kept before there was a choice: so many builds, none of them picked. */
const keptBefore = (count: number): Builds => ({
  ...DEFAULT_BUILDS,
  builds: Array.from({ length: count }, (_, i) => buildOf(String(i + 1))),
  nextId: count + 1,
});

const idsOf = (state: Builds) => comparedOf(state).map(({ build }) => build.id);

const coloursOf = (state: Builds) =>
  Object.fromEntries(comparedOf(state).map(({ build, colour }) => [build.id, colour]));

describe('the builds compared', () => {
  it('are the first six of state kept before, each with its colour, the first the baseline', () => {
    const state = keptBefore(8);
    expect(idsOf(state)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(coloursOf(state)).toEqual({ 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 });
    expect(baselineOf(state)?.build.id).toBe('1');
  });

  it('take a build added or copied while fewer than six are, in the first free colour', () => {
    const three = withCompared(keptBefore(4), '2', false);
    const added = duplicateBuild(three, '1');
    expect(idsOf(added)).toEqual(['1', '3', '4', '5']);
    expect(coloursOf(added)).toEqual({ 1: 0, 3: 2, 4: 3, 5: 1 });
    expect(idsOf(duplicateBuild(keptBefore(6), '1'))).toHaveLength(6);
  });

  it('keep their colours as others are ticked, unticked or removed', () => {
    const state = keptBefore(8);
    const fewer = removeBuild(withCompared(state, '2', false), '4');
    expect(coloursOf(fewer)).toEqual({ 1: 0, 3: 2, 5: 4, 6: 5 });
    const ticked = withCompared(withCompared(fewer, '8', true), '7', true);
    expect(coloursOf(ticked)).toEqual({ 1: 0, 3: 2, 5: 4, 6: 5, 7: 3, 8: 1 });
  });

  it('follow tab order, not the order they were ticked in', () => {
    const two = withCompared(withCompared(keptBefore(4), '3', false), '4', false);
    const state = withCompared(withCompared(two, '4', true), '3', true);
    expect(idsOf(withCompared(state, '1', false))).toEqual(['2', '3', '4']);
  });

  it('are six at most and two at least', () => {
    const six = keptBefore(8);
    expect(canToggle(six, '7')).toBe(false);
    expect(withCompared(six, '7', true)).toBe(six);
    const two = keptBefore(2);
    expect(canToggle(two, '1')).toBe(false);
    expect(withCompared(two, '1', false)).toBe(two);
    expect(canToggle(keptBefore(3), '1')).toBe(true);
  });

  it('take the next build in tab order where removing one leaves one', () => {
    const two = withCompared(withCompared(keptBefore(4), '3', false), '4', false);
    expect(idsOf(two)).toEqual(['1', '2']);
    expect(idsOf(removeBuild(two, '1'))).toEqual(['2', '3']);
    expect(idsOf(removeBuild(two, '2'))).toEqual(['1', '3']);
    const last = withCompared(withCompared(keptBefore(4), '1', false), '2', false);
    expect(idsOf(removeBuild(last, '4'))).toEqual(['1', '3']);
  });

  it('hand the baseline to the first compared when it leaves', () => {
    const picked = withBaseline(keptBefore(4), '3');
    expect(baselineOf(picked)?.build.id).toBe('3');
    expect(baselineOf(withCompared(picked, '3', false))?.build.id).toBe('1');
    expect(baselineOf(removeBuild(picked, '3'))?.build.id).toBe('1');
    expect(withBaseline(withCompared(picked, '2', false), '2').compared?.baseline).toBe('3');
  });
});

describe('the builds compared, as kept', () => {
  it('lose builds that are gone, and fall back to the first six where too few are left', () => {
    const builds = keptBefore(3).builds;
    const kept = { colours: { 1: 0, 3: 2, 9: 1 }, baseline: '9' };
    expect(keptCompared({ builds, compared: kept })).toEqual({ colours: { 1: 0, 3: 2 } });
    const few = { colours: { 1: 0, 9: 1 }, baseline: '1' };
    expect(keptCompared({ builds, compared: few })).toBeUndefined();
    const one = { colours: { 1: 0 }, baseline: '1' };
    expect(keptCompared({ builds: builds.slice(0, 1), compared: few })).toEqual(one);
  });
});
