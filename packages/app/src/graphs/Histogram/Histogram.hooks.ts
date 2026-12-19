import { binsOf, quantileWordsOf, runOf, runValueWords } from '../runs';
import { placeOf, REST, runBarsOf } from '../runBars';
import { leftOf } from '../time';
import type { HistogramProps } from './Histogram';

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

/** The name over the picked run's bar, centred on it, clear of the rest's name at the end. */
const pickedOf = (
  { selectedLabel, rest }: HistogramProps,
  middle: number | undefined,
  axis: Axis,
) => {
  if (middle === undefined || selectedLabel === undefined) return undefined;
  const { left } = centredOn(middle, axis);
  return {
    label: selectedLabel,
    style: { left: rest === undefined ? left : `min(${left}, calc(100% - 8.5rem))` },
  };
};

/** What the runs apart are called over their bar, the run picked named with them where it is one. */
const restOf = ({ rest, selectedLabel }: HistogramProps) => {
  if (rest === undefined) return undefined;
  const isPicked = rest.isSelected === true && selectedLabel !== undefined;
  return { label: isPicked ? `${selectedLabel} · ${rest.label}` : rest.label, isPicked };
};

/** Which bar the run picked is in: a bin's, the rest's, or none. */
const pickedBar = ({ rest }: HistogramProps, bin: number) => {
  if (rest?.isSelected === true) return REST;
  return bin === -1 ? undefined : String(bin);
};

/** The runs binned, a bar for each bin with runs in it, where the marks fall and the pick. */
export const useHistogram = (props: HistogramProps) => {
  const { label, values, unit, bins: count = 24, selected, rest, onSelect } = props;
  const places = values.map((value) => placeOf(unit, value));
  const bins = binsOf(places, count);
  const at = bins.findIndex(({ runs }) => selected !== undefined && runs.includes(selected));
  const picked = pickedBar(props, at);
  const { bars, end } = runBarsOf(bins, { unit, picked, rest });
  const axis = { start: bins[0]?.from ?? 0, end };
  const bin = bins[at];
  const quantiles = quantilesOf(props, axis);
  return {
    series: {
      label,
      bars,
      ...axis,
      ...(picked !== undefined && { selected: picked }),
      onSelect: (id: string) => {
        if (id === REST) rest?.onSelect();
        const chosen = bins[Number(id)];
        const run = chosen && runOf(chosen, places);
        if (run !== undefined) onSelect(run);
      },
    },
    picked: pickedOf(props, bin && (bin.from + bin.until) / 2, axis),
    rest: restOf(props),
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
