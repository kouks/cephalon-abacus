import { formatStat } from '@/format/numbers';

import { placeIn, widthIn } from '../time';
import type { WeaponLaneProps } from './WeaponLane';

const counted = (count: number, one: string) =>
  `${formatStat(count)} ${count === 1 ? one : `${one}s`}`;

/** Each stretch's place in the window, each magazine's ticks across its box, and the lane in words. */
export const useWeaponLane = ({ magazines, reloads, forms, start = 0, end }: WeaponLaneProps) => {
  const scale = { start, end };
  const place = ({ t, until }: { t: number; until: number }) => ({
    left: placeIn(t, scale),
    width: widthIn(t, until, scale),
  });
  const shots = magazines.reduce((sum, { shots: own }) => sum + own.length, 0);
  return {
    start,
    summary: [
      counted(magazines.length, 'magazine'),
      counted(shots, 'shot'),
      ...(reloads.length > 0 ? [counted(reloads.length, 'reload')] : []),
      ...(forms.length > 0 ? [`${counted(forms.length, 'stretch')} in the Incarnon form`] : []),
    ].join(', '),
    forms: forms.map((form) => ({ id: form.id, style: place(form) })),
    reloads: reloads.map((reload) => ({
      id: reload.id,
      label: reload.label,
      style: place(reload),
    })),
    magazines: magazines.map((magazine) => ({
      id: magazine.id,
      label: magazine.label,
      style: place(magazine),
      ticks: magazine.shots.map((t) => {
        const length = magazine.until - magazine.t;
        return `${String(length > 0 ? ((t - magazine.t) / length) * 100 : 0)}%`;
      }),
    })),
  };
};
