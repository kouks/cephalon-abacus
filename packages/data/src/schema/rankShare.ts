import { must } from '../assert';

import type { Module } from './module';

/** The share of its max-rank values a module has at a rank. */
export const rankShareOf = ({ rank }: Pick<Module, 'rank'>, at: number): number => {
  if (rank === undefined) return 1;
  if (rank.perRank === 'linear') return (at + 1) / (rank.max + 1);
  return must(rank.perRank[at], 'The schema requires a share per rank');
};
