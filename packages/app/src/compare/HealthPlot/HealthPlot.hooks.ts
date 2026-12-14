import { buildColour, buildPaint } from '../buildColours';
import { healthOf, timeAt, timeTicksOf } from '../fightRows';
import type { HealthPlotProps } from './HealthPlot';

/** Each build's line on the plot, the dot where it ends, and the health's ticks up the right. */
export const useHealthPlot = ({ builds, end, isMonteCarlo }: HealthPlotProps) => {
  const health = healthOf(builds, isMonteCarlo);
  const x = timeAt(end);
  const y = (value: number) => `${(100 - (value / (health.most || 1)) * 100).toFixed(4)}%`;
  return {
    label: health.label,
    times: timeTicksOf(end),
    ticks: health.ticks.map(({ value, label }) => ({ label, style: { top: y(value) } })),
    lines: health.lines.map((line) => ({
      ...line,
      series: { points: line.points, end, most: health.most, color: buildColour(line.colour) },
      style: { ...buildPaint(line.colour), left: x(line.end.t), top: y(line.end.value) },
    })),
  };
};
