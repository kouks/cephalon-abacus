import type { Attack } from '@abacus/data/schema/attack';
import type { Scenario } from '@abacus/data/schema/scenario';

import type { Tennokai } from '@/build/tennokai';
import type { LeftOut } from '@/build/leftOut';
import type { Loadout } from '@/build/loadout';
import type { Warning } from '@/build/types';

import { tennokaiHeavyOf } from './firingModes';
import type { ByMultiplier } from './rotationCount';
import type { RotationStep, Setting } from './rotationSwings';
import { stepOf } from './rotationSwings';

const sum = (steps: readonly RotationStep[], of: (step: RotationStep) => number) =>
  steps.reduce((total, step) => total + step.count * of(step), 0);

/**
 * How often an opportunity is up as a cycle's heavy attack comes (BIBLE §12): one opened by a swing
 * of those in its window before it, each with the chance, or one each `every` swings.
 */
export const tennokaiShare = (
  { chance, every, window }: Tennokai,
  swings: readonly RotationStep[],
) => {
  const count = sum(swings, () => 1);
  const seconds = sum(swings, (step) => step.seconds);
  if (count === 0 || seconds === 0) return 0;
  // shortcut: the swings in the window are its share of the climb's, of the same length; and every
  // swing's place among `every` is as likely; count them in order if a stance's swings differ much.
  const inWindow = Math.min(count, (window * count) / seconds);
  return every === undefined ? 1 - (1 - chance) ** inWindow : Math.min(1, inWindow / every);
};

type Climbed = {
  readonly heavy: Attack;
  readonly swings: readonly RotationStep[];
  readonly heavies: readonly ByMultiplier[];
};

/**
 * A cycle's Tennokai heavy attacks, as many as the share: one comes before the heavy attack, at the
 * count the swings got to, and keeps it, so the heavy attack follows it (BIBLE §12).
 */
export const tennokaiSteps = (setting: Setting, { heavy, swings, heavies }: Climbed) => {
  const rules = setting.combo.tennokai;
  const share = rules === undefined ? 0 : tennokaiShare(rules, swings);
  if (share === 0) return { steps: [] };
  const { loadout, attack } = tennokaiHeavyOf(setting.loadout, heavy);
  const landings = [{ attack }];
  const steps = heavies.map((each): RotationStep => ({
    ...stepOf({ ...setting, loadout }, { landings }, { ...each, count: each.count * share }),
    tennokai: true,
  }));
  return { steps, share };
};

type Asked = Pick<Scenario['build'], 'heavyAt' | 'heavyOnOpportunity'>;

/**
 * What the numbers leave out of Tennokai, where it is enabled (BIBLE §12): how much faster its heavy
 * attacks wind up, wherever some are swung, and the closed form's, on opportunities.
 */
export const tennokaiLeftOut = (
  { heavyAt, heavyOnOpportunity }: Asked,
  { loadout, attackId }: { readonly loadout: Loadout; readonly attackId: string },
): readonly Warning[] => {
  if (loadout.combo?.tennokai === undefined) return [];
  const found: readonly (readonly [LeftOut, boolean])[] = [
    ['tennokaiWindUp', heavyAt !== undefined || heavyOnOpportunity !== undefined],
    ['tennokaiHeavies', heavyOnOpportunity !== undefined],
  ];
  return found
    .filter(([, isLeftOut]) => isLeftOut)
    .map(([what]) => ({ code: 'leftOut', attackId, what }));
};
