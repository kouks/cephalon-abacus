import { describe, expect, it } from 'vitest';

import { seededDraws } from '@/resolve/seeded';

import { countsOf, drawnDeal, evenDeal } from './kinds';

const tally = (kinds: readonly string[]) =>
  Object.fromEntries(
    [...new Set(kinds)].map((id) => [id, kinds.filter((each) => each === id).length]),
  );

const counted = (roster: Parameters<typeof countsOf>[0], count: number) =>
  Object.fromEntries(countsOf(roster, count));

describe('how many of each kind', () => {
  it('takes the counts first and shares out what they leave', () => {
    const roster = [
      { id: 'heavy-gunner', count: 2 },
      { id: 'lancer', share: 3 },
      { id: 'trooper', share: 1 },
    ];
    expect(counted(roster, 10)).toEqual({
      'heavy-gunner': 2,
      lancer: 6,
      trooper: 2,
    });
  });

  it('gives what is left over to the largest remainders, the earlier on a tie', () => {
    const roster = [
      { id: 'a', share: 1 },
      { id: 'b', share: 1 },
      { id: 'c', share: 1 },
    ];
    expect(counted(roster, 5)).toEqual({ a: 2, b: 2, c: 1 });
    expect(
      counted(
        [
          { id: 'a', share: 2 },
          { id: 'b', share: 1 },
        ],
        4,
      ),
    ).toEqual({ a: 3, b: 1 });
  });

  it('leaves the shares none where the counts pass the group', () => {
    const roster = [
      { id: 'a', count: 5 },
      { id: 'b', share: 1 },
    ];
    expect(counted(roster, 3)).toEqual({ a: 5, b: 0 });
  });

  it('adds up the same kind named twice', () => {
    expect(
      counted(
        [
          { id: 'a', count: 1 },
          { id: 'a', share: 1 },
        ],
        3,
      ),
    ).toEqual({ a: 3 });
  });
});

describe('dealing the kinds', () => {
  it('deals each kind as often as its count, spread evenly', () => {
    const kinds = evenDeal(
      new Map([
        ['a', 8],
        ['b', 4],
      ]),
    );
    expect(tally(kinds)).toEqual({ a: 8, b: 4 });
    expect(kinds.join('')).toBe('abaabaabaaba');
  });

  it('gives every pack of a packed group its mix', () => {
    const kinds = evenDeal(
      new Map([
        ['a', 6],
        ['b', 6],
      ]),
    );
    const packs = [0, 1, 2].map((pack) => tally(kinds.slice(pack * 4, pack * 4 + 4)));
    expect(packs).toEqual([
      { a: 2, b: 2 },
      { a: 2, b: 2 },
      { a: 2, b: 2 },
    ]);
  });

  it('keeps the counts and each pack in its places in a drawn deal', () => {
    const even = evenDeal(
      new Map([
        ['a', 6],
        ['b', 3],
        ['c', 3],
      ]),
    );
    const packs = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2];
    const drawn = drawnDeal(even, packs, seededDraws(7));
    expect(tally(drawn)).toEqual(tally(even));
  });

  it('deals the same for the same draws, and otherwise for others', () => {
    const even = evenDeal(
      new Map([
        ['a', 5],
        ['b', 5],
      ]),
    );
    const packs = even.map(() => 0);
    const deal = (seed: number) => drawnDeal(even, packs, seededDraws(seed)).join('');
    expect(deal(3)).toBe(deal(3));
    expect(new Set([1, 2, 3, 4, 5].map(deal)).size).toBeGreaterThan(1);
  });
});
