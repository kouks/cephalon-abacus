import { formatDamage, formatSeconds } from '@/format/numbers';
import { theme } from '@/theme/Theme.css';

import { binsOf, quantileWordsOf, type RunBin, runOf, runValueWords } from '../runs';
import type { Bar } from '../series';
import { leftOf } from '../time';
import type { HistogramProps } from './Histogram';

type Unit = HistogramProps['unit'];

/** Where a value sits along the plot: the best on the left, so DPS runs from its most. */
const placeOf = (unit: Unit, value: number) => (unit === 'dps' ? -value : value);

const stretchOf = (unit: Unit, { from, until }: RunBin) =>
  unit === 'dps'
    ? `${formatDamage(-until)} to ${formatDamage(-from)} DPS`
    : `${formatSeconds(from)} to ${formatSeconds(until)}`;

const barOf =
  (unit: Unit, picked: number) =>
  (bin: RunBin, index: number): Bar => {
    const count = bin.runs.length;
    const runs = `${String(count)} ${count === 1 ? 'run' : 'runs'}`;
    return {
      id: String(index),
      t: bin.from,
      until: bin.until,
      label: `${runs} ${unit === 'dps' ? 'at' : 'killed in'} ${stretchOf(unit, bin)}`,
      segments: [
        {
          key: 'runs',
          value: count,
          color: index === picked ? theme.color.accent.base : theme.color.text.muted,
        },
      ],
    };
  };

type Axis = { readonly start: number; readonly end: number };

/** A place on the plot, kept far enough in that a label centred on it stays inside. */
const centredOn = (place: number, { start, end }: Axis) => ({
  left: `clamp(4.5rem, ${leftOf(place - start, end - start)}, calc(100% - 4.5rem))`,
});

/** Each mark's value in words, and, for a time, the DPS of the run that took it. */
const quantilesOf = ({ values, unit, dps }: HistogramProps, axis: Axis) =>
  quantileWordsOf(values, unit).map(({ key, label, value, words, more }) => {
    const runDps = dps?.[values.indexOf(value)];
    return {
      key,
      label,
      place: placeOf(unit, value),
      value: `${words}${more}`,
      ...(unit === 'seconds' && runDps !== undefined && { detail: runValueWords('dps', runDps) }),
      style: centredOn(placeOf(unit, value), axis),
    };
  });

/** Marks closer than this share of the plot leave no room for their labels between them. */
const ROOM = 0.25;

const isCrowded = (places: readonly number[], { start, end }: Axis) =>
  places.some(
    (place, index) =>
      index > 0 && Math.abs(place - (places[index - 1] ?? place)) < ROOM * (end - start),
  );

/** The name over the picked run's bar, centred on it. */
const pickedOf = (bin: RunBin | undefined, label: string | undefined, axis: Axis) =>
  bin === undefined || label === undefined
    ? undefined
    : { label, style: centredOn((bin.from + bin.until) / 2, axis) };

/** The runs binned, a bar for each bin with runs in it, where the marks fall and the pick. */
export const useHistogram = (props: HistogramProps) => {
  const { label, values, unit, bins: count = 24, selected, selectedLabel, onSelect } = props;
  const places = values.map((value) => placeOf(unit, value));
  const bins = binsOf(places, count);
  const axis = { start: bins[0]?.from ?? 0, end: bins.at(-1)?.until ?? 1 };
  const picked = bins.findIndex(({ runs }) => selected !== undefined && runs.includes(selected));
  const quantiles = quantilesOf(props, axis);
  return {
    series: {
      label,
      bars: bins.map(barOf(unit, picked)).filter((_, index) => (bins[index]?.runs.length ?? 0) > 0),
      ...axis,
      ...(picked === -1 ? {} : { selected: String(picked) }),
      onSelect: (id: string) => {
        const bin = bins[Number(id)];
        const run = bin && runOf(bin, places);
        if (run !== undefined) onSelect(run);
      },
    },
    picked: pickedOf(bins[picked], selectedLabel, axis),
    marks: quantiles.map(({ key, place }) => ({
      key,
      style: { left: leftOf(place - axis.start, axis.end - axis.start) },
    })),
    quantiles,
    isCrowded: isCrowded(
      quantiles.map(({ place }) => place),
      axis,
    ),
  };
};
