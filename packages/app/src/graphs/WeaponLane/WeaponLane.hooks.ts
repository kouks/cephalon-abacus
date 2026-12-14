import { counted } from '@/format/attackWords';

import { placeIn, widthIn } from '../time';
import type { WeaponLaneProps } from './WeaponLane';

/** Each stretch's place in the window, each magazine's ticks across its box, and the lane in words. */
export const useWeaponLane = (props: WeaponLaneProps) => {
  const { magazines, reloads, forms, start = 0, end } = props;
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
      counted(shots, props.shot),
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
