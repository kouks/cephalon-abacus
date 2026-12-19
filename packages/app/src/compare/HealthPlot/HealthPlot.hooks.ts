import { buildColour, buildPaint } from '../buildColours';
import { endLabelsOf, healthOf, timeAt, timeTicksOf } from '../fightRows';
import { fightWordsOf } from '../fightWords';
import type { HealthPlotProps } from './HealthPlot';

/** Each build's line on the plot, the dot where it ends, its letter, and the health's ticks. */
export const useHealthPlot = ({ builds, end, isMonteCarlo, isGroup }: HealthPlotProps) => {
  const health = healthOf(builds, isMonteCarlo, fightWordsOf(isGroup));
  const x = timeAt(end);
  const y = (value: number) => `${(100 - (value / (health.most || 1)) * 100).toFixed(4)}%`;
  const at = ({ t, value }: { readonly t: number; readonly value: number }) => ({
    left: x(t),
    top: y(value),
  });
  return {
    label: health.label,
    times: timeTicksOf(end),
    ticks: health.ticks.map(({ value, label }) => ({ label, style: { top: y(value) } })),
    lines: health.lines.map((line) => ({
      ...line,
      series: {
        points: line.points,
        end,
        until: line.end.t,
        most: health.most,
        color: buildColour(line.colour),
      },
      style: { ...buildPaint(line.colour), ...at(line.end) },
    })),
    labels: endLabelsOf(health.lines, { end, most: health.most }).map((label) => ({
      ...label,
      style: at(label.end),
      /** In the last tenth, clear of the health's ticks up the right. */
      isLeft: label.end.t >= end * 0.9,
    })),
  };
};
