import { comboWords } from '@/engine/multipliers';
import { patchedBuild } from '@/combat/combat';
import { numberOrNone } from '@/combat/combatFields';
import { formatShare } from '@/format/numbers';

import {
  attackOf,
  combosDiffer,
  combosOf,
  hasMeleeForm,
  INPUTS,
  MELEE_AIM,
  isHeavy,
  isNormal,
  modeLabel,
  namedStancesOf,
  slottedOf,
} from '../meleeSetup';
import { withAttack, withCombo, withStance } from '../meleeWrites';
import type { MeleeDialogProps } from './MeleeDialog';

const NONE = 'none';

/** A heavy attack only to turn the Incarnon form on, as the build says it (ABA-377). */
const FORM = 'form';
/** The most a weapon with no `comboMost` gets to: 12x. */
const MOST = 12;
/** More firing modes than this take a Select, not segments. */
const MOST_SEGMENTS = 5;

const stanceField = ({ build, context, onChange }: MeleeDialogProps) => {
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

const startField = ({ build, context, onChange }: MeleeDialogProps) => ({
  label: 'Starting combo',
  description: comboWords(build.combo ?? 0, context.weapon),
  value: build.combo ?? 0,
  minValue: 0,
  onChange: numberOrNone((combo) => {
    onChange(patchedBuild(build, { combo }));
  }),
});

const attackField = ({ build, context, onChange }: MeleeDialogProps) => ({
  label: 'Attack',
  options: context.modes.map((mode) => ({ id: mode.attackId, label: modeLabel(mode) })),
  value: attackOf(build, context)?.attackId ?? '',
  onChange: (id: string) => {
    onChange(withAttack(build, id, context));
  },
  isSelect: context.modes.length > MOST_SEGMENTS,
});

/** The stance's combos, or the class's own, where the normal attack swings one of several. */
const comboField = ({ build, context, onChange }: MeleeDialogProps) => {
  const combos = combosOf(build, context);
  if (!isNormal(build, context) || !combosDiffer(combos)) return undefined;
  const inputs = combos.map(({ input }) => input);
  return {
    label: 'Combo',
    options: combos.map(({ input, name }) => ({
      id: input,
      label: INPUTS[input],
      ...(name !== undefined && { detail: name }),
    })),
    value: build.stance?.combo ?? inputs[0] ?? '',
    onChange: (id: string) => {
      const input = inputs.find((each) => each === id);
      if (input !== undefined) onChange(withCombo(build, input));
    },
  };
};

/** The heavy rule an option writes: none, one only to turn the Incarnon form on, or a multiplier. */
const heavyAtOf = (id: string) => {
  if (id === NONE) return undefined;
  return id === FORM ? FORM : Number(id);
};

/**
 * When to heavy attack: never, only to turn a melee Incarnon form on where the weapon has one
 * (ABA-386), or at a combo multiplier; none for a heavy attack itself.
 */
const heavyField = ({ build, context, onChange }: MeleeDialogProps) => {
  if (isHeavy(build, context)) return undefined;
  const most = context.weapon.melee?.comboMost ?? MOST;
  const multipliers = Array.from({ length: most }, (_, index) => index + 1);
  return {
    label: 'Heavy attack',
    options: [
      { id: NONE, label: 'Never' },
      ...(hasMeleeForm(context) ? [{ id: FORM, label: 'To activate Incarnon' }] : []),
      ...multipliers.map((at) => ({ id: String(at), label: `At ${String(at)}x combo` })),
    ],
    value: String(build.heavyAt ?? NONE),
    onChange: (id: string) => onChange(patchedBuild(build, { heavyAt: heavyAtOf(id) })),
  };
};

/** A heavy attack on each Tennokai opportunity, beside the heavy rule, with a Tennokai mod (ABA-428). */
const tennokaiField = ({ build, context, onChange }: MeleeDialogProps) => {
  if (!context.hasTennokai || isHeavy(build, context)) return undefined;
  return {
    label: 'Heavy on Tennokai',
    states: { on: 'Every opportunity', off: 'Never' },
    isSelected: build.heavyOnOpportunity === true,
    onChange: (isOn: boolean) => {
      onChange(patchedBuild(build, { heavyOnOpportunity: isOn ? true : undefined }));
    },
  };
};

/** Each field of the dialog, each writing its change into the build at once. */
export const useMeleeDialog = (props: MeleeDialogProps) => ({
  stance: stanceField(props),
  start: startField(props),
  attack: attackField(props),
  combo: comboField(props),
  heavy: heavyField(props),
  tennokai: tennokaiField(props),
  foot: `Melee hits land on the head ${formatShare(MELEE_AIM.head)} of the time`,
});
