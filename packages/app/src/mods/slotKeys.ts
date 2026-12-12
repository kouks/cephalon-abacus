import type { ButtonProps } from 'react-aria-components';

import type { ModSlotProps } from './ModSlot/ModSlot';

/** Alt and an arrow: how many slots it moves a mod, in a grid of 4 columns. */
const NUDGES: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -4,
  ArrowDown: 4,
};

type KeyboardEvent = Parameters<NonNullable<ButtonProps['onKeyDown']>>[0];

const STEPS: Readonly<Record<string, number>> = { '+': 1, '=': 1, '-': -1 };

/** + or − its mod's rank, within 0 and its max; false where the key isn't one. */
const stepRank = ({ equipped, onRankChange }: ModSlotProps, key: string) => {
  const step = STEPS[key];
  if (equipped === undefined || step === undefined || onRankChange === undefined) return false;
  const next = equipped.rank + step;
  if (next >= 0 && next <= (equipped.mod.rank?.max ?? 0)) onRankChange(next);
  return true;
};

/** Its keys: Delete removes its mod, Alt and an arrow moves it, + and − change its rank. */
export const keysOf = (props: ModSlotProps) => (event: KeyboardEvent) => {
  const { equipped, onRemove, onNudge } = props;
  if (equipped === undefined) return;
  const by = event.altKey ? NUDGES[event.key] : undefined;
  if (by !== undefined && onNudge !== undefined) onNudge(by);
  else if (event.key === 'Delete' || event.key === 'Backspace') onRemove();
  else if (!stepRank(props, event.key)) event.continuePropagation();
};
