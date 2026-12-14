import type { SimulationResult, Spread, Step } from '@abacus/engine';

import { formatCompact, formatDamage, formatSeconds, formatStat } from '@/format/numbers';
import { placeIn, ticksOf } from '@/graphs/time';

/** A compared build's fight, as the graphs draw it (ABA-408). */
export type FightBuild = {
  readonly id: string;
  readonly letter: string;
  /** "A · Felarx · Crit". */
  readonly name: string;
  readonly colour: number;
  /** The run drawn: the median of its runs, or in expected value its one fight. */
  readonly run?: SimulationResult;
  /** How its runs came out, in Monte Carlo. */
  readonly spread?: Spread;
};

/** The time axis's steps: 0, 5, 10, 15 and 20 s of a 20 s fight. */
const STEPS = 4;

/** The health axis's steps, from none to the most. */
const HEALTH_STEPS = 3;

/** A time's place across the fight's graphs, which share one axis, as a CSS length. */
export const timeAt = (end: number) => (t: number) => placeIn(Math.min(t, end), { end });

/** The time axis's ticks, and the lines down each graph at them. */
export const timeTicksOf = (end: number) =>
  ticksOf(end, STEPS).map((t) => ({ t, label: `${formatStat(t)} s`, left: timeAt(end)(t) }));

/** Where a line ends: where it killed, or the health it left. */
const endOf = (run: SimulationResult, points: readonly Step[]) => ({
  t: run.timeToKill ?? run.lasted,
  value: run.timeToKill === undefined ? (points.at(-1)?.value ?? 0) : 0,
});

const endWords = ({ letter }: FightBuild, run: SimulationResult, left: number) =>
  run.timeToKill === undefined
    ? `${letter} leaves it ${formatDamage(left)} health after ${formatSeconds(run.lasted)}`
    : `${letter} kills at ${formatSeconds(run.timeToKill)}`;

/** Each build's health line, the health at the top, its ticks, and the plot's words. */
export const healthOf = (builds: readonly FightBuild[], isMonteCarlo: boolean) => {
  const lines = builds.flatMap((build) => {
    if (build.run === undefined) return [];
    const points = build.run.timeline.layers.health;
    const end = endOf(build.run, points);
    return [{ ...build, points, end, words: endWords(build, build.run, end.value) }];
  });
  const most = Math.max(0, ...lines.map(({ points }) => points[0]?.value ?? 0));
  const over = isMonteCarlo ? 'each build’s median run' : 'each build’s fight';
  return {
    lines,
    most,
    ticks: ticksOf(most, HEALTH_STEPS).map((value) => ({ value, label: formatCompact(value) })),
    label: `The enemy’s health over ${over}: ${lines.map(({ words }) => words).join(', ')}.`,
  };
};

/** How near two lines' ends may be, as shares of the axes, before their letters overlap. */
const NEAR = { t: 0.02, value: 0.1 };

type End = { readonly t: number; readonly value: number };

/** The letters where the lines end: ends too near to tell apart share one, "A · B". */
export const endLabelsOf = (
  lines: readonly { readonly id: string; readonly letter: string; readonly end: End }[],
  axes: { readonly end: number; readonly most: number },
) => {
  const labels: { id: string; letters: string[]; end: End }[] = [];
  for (const { id, letter, end } of lines) {
    const near = labels.find(
      (label) =>
        Math.abs(label.end.t - end.t) <= axes.end * NEAR.t &&
        Math.abs(label.end.value - end.value) <= axes.most * NEAR.value,
    );
    if (near === undefined) labels.push({ id, letters: [letter], end });
    else near.letters.push(letter);
  }
  return labels.map(({ id, letters, end }) => ({ id, text: letters.join(' · '), end }));
};

/** A build's time to kill on the strip: a rod from p10 to p90, a bead at the median, or neither. */
type KillMark = {
  readonly rod?: { readonly from: number; readonly until: number };
  readonly bead?: number;
  readonly words: string;
};

/** A time, or past the fight's end where the runs didn't kill. */
const secondsOr = (t: number | undefined, end: number) =>
  t === undefined ? `past ${formatSeconds(end)}` : formatSeconds(t);

/** A build's rod from its 10th to its 90th percentile and its bead at the median, in Monte Carlo. */
const spreadMark = ({ letter, spread }: FightBuild, end: number): KillMark => {
  if (spread === undefined || spread.killed === 0) return { words: `${letter}: none killed` };
  const { p10, median, p90 } = spread.timeToKill;
  const most = `most runs ${secondsOr(p10, end)} to ${secondsOr(p90, end)}`;
  return {
    rod: { from: p10 ?? end, until: p90 ?? end },
    ...(median !== undefined && { bead: median }),
    words: `${letter}: median ${secondsOr(median, end)}, ${most}`,
  };
};

/** In expected value, the one fight's time to kill: a bead alone. */
const fightMark = ({ letter, run }: FightBuild): KillMark =>
  run?.timeToKill === undefined
    ? { words: `${letter}: none killed` }
    : { bead: run.timeToKill, words: `${letter}: ${formatSeconds(run.timeToKill)}` };

/** Each build's time to kill on the strip, and the strip's words. */
export const killsOf = (builds: readonly FightBuild[], end: number) => {
  const runs = builds.find(({ spread }) => spread !== undefined)?.spread?.runs;
  const marks = builds.map((build) => ({
    ...build,
    ...(runs === undefined ? fightMark(build) : spreadMark(build, end)),
  }));
  const over = runs === undefined ? 'Time to kill.' : `Time to kill over ${String(runs)} runs.`;
  return { marks, label: [over, ...marks.map(({ words }) => `${words}.`)].join(' ') };
};
