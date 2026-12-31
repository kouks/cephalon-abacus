import { comboWords } from '@/engine/multipliers';
import { patchedBuild } from '@/combat/combat';
import { numberOrNone } from '@/combat/combatFields';

import type { MeleeDialogProps } from './MeleeDialog/MeleeDialog';
import { MELEE_HEADSHOTS, namedStancesOf, slottedOf } from './meleeSetup';
import { withStance } from './meleeWrites';

export const NONE = 'none';

/** The stance in its slot: none, or one of the class's named ones. */
export const stanceField = ({ build, context, onChange }: MeleeDialogProps) => {
  const slotted = slottedOf(build, context);
  return {
    label: 'Stance',
    options: [
      { id: NONE, label: 'None' },
      ...namedStancesOf(context).map(({ id, name }) => ({ id, label: name })),
    ],
    value: slotted?.id ?? NONE,
    ...(slotted !== undefined && { description: '+10 capacity' }),
    onChange: (id: string) => {
      onChange(withStance(build, id === NONE ? undefined : id, context));
    },
  };
};

/** The hits on the combo counter as the fight starts. */
export const startField = ({ build, context, onChange }: MeleeDialogProps) => ({
  label: 'Starting combo',
  description: comboWords(build.combo ?? 0, context.weapon),
  value: build.combo ?? 0,
  minValue: 0,
  onChange: numberOrNone((combo) => {
    onChange(patchedBuild(build, { combo }));
  }),
});

/** How many of its hits land on the head: 15% again where it is cleared (ABA-661). */
export const headshotsField = ({ headshots, onHeadshotsChange }: MeleeDialogProps) => ({
  label: 'Headshots',
  unit: 'percent' as const,
  value: headshots,
  minValue: 0,
  maxValue: 1,
  step: 0.05,
  onChange: numberOrNone((share = MELEE_HEADSHOTS) => {
    onHeadshotsChange(share);
  }),
});
