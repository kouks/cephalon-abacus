import { metricsOf, noticeCounts } from '../results';
import type { ResultsBarProps } from './ResultsBar';

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** The metrics, and the notice buttons' words where there is something to show. */
export const useResultsBar = ({ result, fight, isFightOutOfDate, words }: ResultsBarProps) => {
  const counts = noticeCounts(result, fight);
  return {
    metrics: metricsOf(result, { fight, isFightOutOfDate, words }),
    warnings:
      counts.warnings > 0
        ? `Show ${counts.warnings} ${plural(counts.warnings, 'warning', 'warnings')}`
        : undefined,
    leftOut: counts.leftOut > 0 ? `Show ${counts.leftOut} left out` : undefined,
    assumed: counts.assumed > 0 ? `Show ${counts.assumed} assumed` : undefined,
  };
};
