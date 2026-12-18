import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { procOf } from '@/testing/tick';

import type { TimelineEvent } from './events';
import { RANK } from './events';
import type { Queue } from './queue';
import { pop, push, queueOf } from './queue';

const fire = (at: number, weight = 1): TimelineEvent => ({ kind: 'fire', at, weight });
const reloadStart = (at: number): TimelineEvent => ({ kind: 'reloadStart', at });
const reloadEnd = (at: number): TimelineEvent => ({ kind: 'reloadEnd', at });

/** Every event, in the order the queue gives them, which leaves it empty. */
const drain = (queue: Queue): readonly TimelineEvent[] => {
  const event = pop(queue);
  return event === undefined ? [] : [event, ...drain(queue)];
};

const inOrder = (events: readonly TimelineEvent[]) => drain(queueOf(events));

/** A stable sort by time and kind, which keeps events that tie in the order they came in. */
const stablySorted = (events: readonly TimelineEvent[]) =>
  events.toSorted((a, b) => a.at - b.at || RANK[a.kind] - RANK[b.kind]);

/** The first event the queue gives, then the rest, with more added after the first. */
const givenAround = (first: readonly TimelineEvent[], then: readonly TimelineEvent[]) => {
  const queue = queueOf(first);
  const given = pop(queue);
  push(queue, then);
  return { given, rest: drain(queue) };
};

const without = (events: readonly TimelineEvent[], one: TimelineEvent | undefined) =>
  events.filter((event) => event !== one);

describe('the event queue', () => {
  it('gives the soonest event first', () => {
    expect(inOrder([fire(2), fire(0.5), fire(1)]).map(({ at }) => at)).toEqual([0.5, 1, 2]);
  });

  it('gives events at the same time in the order of their kinds', () => {
    const death: TimelineEvent = { kind: 'enemyDeath', at: 1, enemy: 0 };
    const tick: TimelineEvent = { kind: 'procTick', at: 1, proc: procOf(), enemy: 0 };
    const pulse: TimelineEvent = { kind: 'pulseTick', at: 1, status: 'gas-cloud', enemy: 0 };
    const events = [reloadStart(1), pulse, tick, fire(1), reloadEnd(1), death];
    expect(inOrder(events).map(({ kind }) => kind)).toEqual([
      'enemyDeath',
      'reloadEnd',
      'fire',
      'procTick',
      'pulseTick',
      'reloadStart',
    ]);
  });

  it('gives events of one kind at the same time first added first', () => {
    const later = queueOf([fire(1, 0.25)]);
    push(later, [fire(1, 0.5), fire(0)]);
    expect(drain(later)).toEqual([fire(0), fire(1, 0.25), fire(1, 0.5)]);
  });

  it('has nothing to give when empty, and stays empty', () => {
    const queue = queueOf([]);
    expect(pop(queue)).toBeUndefined();
    expect(pop(queue)).toBeUndefined();
  });

  it('gives events added between those it gave in their place', () => {
    const queue = queueOf([fire(1), fire(3)]);
    expect(pop(queue)).toEqual(fire(1));
    push(queue, [fire(2), fire(0.5)]);
    expect(drain(queue)).toEqual([fire(0.5), fire(2), fire(3)]);
  });

  const kinds = fc.constantFrom<'fire' | 'reloadStart' | 'reloadEnd'>(
    'fire',
    'reloadStart',
    'reloadEnd',
  );
  const events = fc.array(
    fc.record({
      kind: kinds,
      at: fc.integer({ min: 0, max: 5 }),
      weight: fc.integer({ min: 0, max: 1000 }),
    }),
  );

  it('gives any events sorted by time, then kind, then the order they came in', () => {
    fc.assert(
      fc.property(events, (added) => {
        expect(inOrder(added)).toEqual(stablySorted(added));
      }),
    );
  });

  it('gives them so however they come in, between those it gives', () => {
    fc.assert(
      fc.property(events, events, (first, then) => {
        const { given, rest } = givenAround(first, then);
        expect(given).toEqual(stablySorted(first)[0]);
        expect(rest).toEqual(stablySorted(without([...first, ...then], given)));
      }),
    );
  });
});
