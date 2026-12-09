import { formatSeconds } from '@/format/numbers';
import { theme } from '@/theme/Theme.css';

import { binsOf, quantileOf, type RunBin, runOf } from '../runs';
import type { Bar } from '../series';
import { leftOf } from '../time';
import type { HistogramProps } from './Histogram';
import * as styles from './Histogram.css';

const QUANTILES = [
  { key: 'p10', share: 0.1, className: styles.edge },
  { key: 'median', share: 0.5, className: styles.median },
  { key: 'p90', share: 0.9, className: styles.edge },
] as const;

const stretchOf = ({ from, until }: RunBin) => `${formatSeconds(from)} to ${formatSeconds(until)}`;

const barOf = (bin: RunBin, index: number): Bar => ({
  id: String(index),
  t: bin.from,
  until: bin.until,
  label: `${String(bin.runs.length)} ${bin.runs.length === 1 ? 'run' : 'runs'} killed in ${stretchOf(bin)}`,
  segments: [{ key: 'runs', value: bin.runs.length, color: theme.color.text.muted }],
});

/** The bins with runs in them, as rows. */
const tableOf = (caption: string, bins: readonly RunBin[]) => ({
  caption,
  columns: ['Time to kill', 'Runs'],
  rows: bins
    .filter(({ runs }) => runs.length > 0)
    .map((bin) => [stretchOf(bin), String(bin.runs.length)]),
});

/** The runs binned, a bar for each bin with runs in it, and where the quantiles fall. */
export const useHistogram = ({
  label,
  times,
  bins: count = 30,
  selected,
  onSelect,
}: HistogramProps) => {
  const bins = binsOf(times, count);
  const start = bins[0]?.from ?? 0;
  const end = bins.at(-1)?.until ?? 1;
  const bars = bins.map(barOf).filter((_, index) => (bins[index]?.runs.length ?? 0) > 0);
  const picked = bins.findIndex(({ runs }) => selected !== undefined && runs.includes(selected));
  const quantiles = QUANTILES.map((quantile) => ({
    ...quantile,
    at: quantileOf(times, quantile.share),
  }));
  return {
    series: {
      label,
      bars,
      start,
      end,
      ...(picked === -1 ? {} : { selected: String(picked) }),
      onSelect: (id: string) => {
        const bin = bins[Number(id)];
        const run = bin && runOf(bin, times);
        if (run !== undefined) onSelect(run);
      },
    },
    marks: quantiles.map(({ key, className, at }) => ({
      key,
      className,
      style: { left: leftOf(at - start, end - start) },
    })),
    quantiles: quantiles.map(({ key, at }) => ({ key, value: formatSeconds(at) })),
    table: tableOf(label, bins),
  };
};
