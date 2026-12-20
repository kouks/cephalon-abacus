import type { TimelineEvent } from './events';
import type { Fighting } from './fighting';
import { isRefilled } from './weaponCycle';

/** The events a timeline marks that the fight's state doesn't keep. */
export type Happened = Extract<TimelineEvent, { kind: HappenedKind }>;
type HappenedKind = 'reloadStart' | 'reloadEnd' | 'kill' | 'cast';

const HAPPENED: ReadonlySet<TimelineEvent['kind']> = new Set([
  'reloadStart',
  'reloadEnd',
  'kill',
  'cast',
]);

/** What the timeline marks: a reload that a refill came before isn't one (ABA-559). */
export const isHappened = (event: TimelineEvent, { cycle }: Fighting): event is Happened =>
  HAPPENED.has(event.kind) && !(event.kind === 'reloadStart' && isRefilled(cycle));
