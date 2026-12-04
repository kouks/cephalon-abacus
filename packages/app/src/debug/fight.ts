import { assertNever } from '@abacus/data/assert';
import type { SimulationResult, Spread } from '@abacus/engine';

import type { FightReply } from '@/engine/protocol';
import { formatDamage, formatSeconds, formatShare } from '@/format/numbers';

import type { HeadlineNumber } from './outcome';

/** What the page has to show for a fight over time. */
export type FightOutcome =
  | { readonly kind: 'none' }
  | { readonly kind: 'problems'; readonly problems: readonly string[] }
  | {
      readonly kind: 'fight';
      /** The fight, or in Monte Carlo its first run. */
      readonly numbers: readonly HeadlineNumber[];
      /** In Monte Carlo, how every run came out. Empty in expected value. */
      readonly spread: readonly HeadlineNumber[];
    };

/** Monte Carlo's runs so far. */
export type Runs = { readonly done: number; readonly total: number };

const killedAt = (seconds: number | undefined, otherwise: string) =>
  seconds === undefined ? otherwise : formatSeconds(seconds);

/** What a fight's numbers come from. */
export type Fought = Pick<SimulationResult, 'timeToKill' | 'lasted' | 'direct' | 'dot' | 'spread'>;

const numbersOf = ({ timeToKill, lasted, direct, dot }: Fought) => [
  { label: 'Time to kill', value: killedAt(timeToKill, 'Not killed') },
  { label: 'Lasted', value: formatSeconds(lasted) },
  { label: 'Direct damage', value: formatDamage(direct) },
  { label: 'DoT damage', value: formatDamage(dot) },
  { label: 'DPS', value: formatDamage((direct + dot) / lasted) },
];

const QUANTILES = [
  ['mean', 'mean'],
  ['p10', '10th percentile'],
  ['median', 'median'],
  ['p90', '90th percentile'],
] as const;

const spreadOf = (spread: Spread | undefined): readonly HeadlineNumber[] =>
  spread === undefined
    ? []
    : [
        { label: 'Runs', value: formatDamage(spread.runs) },
        { label: 'Seed', value: formatDamage(spread.seed) },
        { label: 'Runs that killed', value: formatShare(spread.killed) },
        ...QUANTILES.map(([key, name]) => ({
          label: `DPS, ${name}`,
          value: formatDamage(spread.dps[key]),
        })),
        ...QUANTILES.map(([key, name]) => ({
          label: `Time to kill, ${name}`,
          value: killedAt(spread.timeToKill[key], 'Not every run killed'),
        })),
      ];

/** The fight's numbers, and in Monte Carlo the spread of its runs. */
export const fightNumbersOf = (fought: Fought) => ({
  numbers: numbersOf(fought),
  spread: spreadOf(fought.spread),
});

export const fightOutcomeOf = (reply: FightReply | undefined): FightOutcome => {
  if (reply === undefined) return { kind: 'none' };
  switch (reply.status) {
    case 'simulated':
      return { kind: 'fight', ...fightNumbersOf(reply.result) };
    case 'invalid':
      return { kind: 'problems', problems: reply.problems };
    case 'failed':
      return { kind: 'problems', problems: [reply.message] };
    default:
      return assertNever(reply);
  }
};

/** 40 of 200. */
export const runsLabel = ({ done, total }: Runs): string =>
  `${formatDamage(done)} of ${formatDamage(total)}`;
