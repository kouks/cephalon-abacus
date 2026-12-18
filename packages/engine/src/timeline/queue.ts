import { must } from '@abacus/data/assert';

import type { TimelineEvent } from './events';
import { RANK } from './events';

type Queued = { readonly event: TimelineEvent; readonly order: number };

/**
 * The events still to come, as a binary heap, and how many have been added (BIBLE §9). A fight's
 * own: `push` and `pop` change it, each in a step per doubling of its events (ABA-517).
 */
export type Queue = { readonly heap: Queued[]; added: number };

/** By time, then by the kinds' fixed order, then first added first: ties go the same way each time. */
const compare = (a: Queued, b: Queued) =>
  a.event.at - b.event.at || RANK[a.event.kind] - RANK[b.event.kind] || a.order - b.order;

const entryAt = (heap: readonly Queued[], at: number) => must(heap[at], 'The heap has the entry');

/** The entry at a place, moved up past every entry that comes after it. */
const siftUp = (heap: Queued[], from: number) => {
  const entry = entryAt(heap, from);
  let at = from;
  while (at > 0) {
    const parent = (at - 1) >> 1;
    const above = entryAt(heap, parent);
    if (compare(above, entry) < 0) break;
    heap[at] = above;
    at = parent;
  }
  heap[at] = entry;
};

/** The child of a place that comes first, if it has one. */
const firstChild = (heap: readonly Queued[], at: number) => {
  const left = 2 * at + 1;
  const [one, other] = [heap[left], heap[left + 1]];
  if (one === undefined) return undefined;
  return other !== undefined && compare(other, one) < 0 ? left + 1 : left;
};

/** The entry at a place, moved down past every entry that comes before it. */
const siftDown = (heap: Queued[], from: number) => {
  const entry = entryAt(heap, from);
  let at = from;
  for (let child = firstChild(heap, at); child !== undefined; child = firstChild(heap, at)) {
    const below = entryAt(heap, child);
    if (compare(entry, below) < 0) break;
    heap[at] = below;
    at = child;
  }
  heap[at] = entry;
};

/** The queue with some more events, each in its place. */
export const push = (queue: Queue, events: readonly TimelineEvent[]) => {
  for (const event of events) {
    queue.heap.push({ event, order: queue.added });
    queue.added += 1;
    siftUp(queue.heap, queue.heap.length - 1);
  }
};

/** A queue of these events. */
export const queueOf = (events: readonly TimelineEvent[]): Queue => {
  const queue = { heap: [], added: 0 };
  push(queue, events);
  return queue;
};

/** The soonest event, if there is one, taken off the queue. No two compare equal, by their order. */
export const pop = (queue: Queue): TimelineEvent | undefined => {
  const { heap } = queue;
  const [first] = heap;
  const last = heap.pop();
  if (first === undefined || last === undefined) return undefined;
  if (heap.length > 0) {
    heap[0] = last;
    siftDown(heap, 0);
  }
  return first.event;
};
