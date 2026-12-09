import type { ComboInput, Stance } from '@abacus/data/schema/stance';

import { comboWords } from '@/engine/multipliers';

import { withBuild } from './combat';
import { type FieldContext, numberOrNone } from './combatFields';

const INPUTS: Readonly<Record<ComboInput, string>> = {
  neutral: 'Neutral',
  forward: 'Forward',
  block: 'Block',
  'forward-block': 'Forward block',
};

const NONE = 'none';
const MOST = 12;

const heavyField = ({ scenario, weapon, onChange }: FieldContext) => {
  const most = weapon.melee?.comboMost ?? MOST;
  const multipliers = Array.from({ length: most }, (_, index) => index + 1);
  return {
    label: 'Heavy attack',
    options: [
      { id: NONE, label: 'Never' },
      ...multipliers.map((at) => ({ id: String(at), label: `At ${String(at)}x combo` })),
    ],
    value: String(scenario.build.heavyAt ?? NONE),
    onChange: (id: string) => {
      onChange(withBuild(scenario, { heavyAt: id === NONE ? undefined : Number(id) }));
    },
  };
};

const inputsOf = (stance: Stance | undefined) => stance?.combos.map(({ input }) => input) ?? [];

const stanceFields = (context: FieldContext, stances: readonly Stance[]) => {
  const { scenario, onChange } = context;
  const chosen = stances.find(({ id }) => id === scenario.build.stance?.id);
  const input = scenario.build.stance?.combo ?? 'neutral';
  const write = (stance: Stance | undefined, combo: ComboInput) => {
    onChange(withBuild(scenario, { stance: stance && { id: stance.id, combo } }));
  };
  return {
    stance: {
      label: 'Stance',
      options: [
        { id: NONE, label: 'None: the firing mode' },
        ...stances.map(({ id, name }) => ({ id, label: name })),
      ],
      value: chosen?.id ?? NONE,
      onChange: (id: string) => {
        const stance = stances.find((each) => each.id === id);
        const inputs = inputsOf(stance);
        write(stance, inputs.includes(input) ? input : (inputs[0] ?? 'neutral'));
      },
    },
    input: {
      label: 'Input',
      options: inputsOf(chosen).map((each) => ({ id: each, label: INPUTS[each] })),
      value: input,
      onChange: (id: string) => {
        write(chosen, inputsOf(chosen).find((each) => each === id) ?? input);
      },
      ...(chosen === undefined && { disabledReason: 'Choose a stance first' }),
    },
  };
};

/** The combo, when to heavy attack, and the stance and its input: a melee weapon's alone. */
export const meleeFields = (context: FieldContext, stances: readonly Stance[]) => {
  const { scenario, weapon, onChange } = context;
  if (weapon.melee === undefined) return undefined;
  const hits = scenario.build.combo ?? 0;
  return {
    combo: {
      label: 'Combo',
      description: comboWords(hits, weapon),
      value: hits,
      minValue: 0,
      onChange: numberOrNone((combo) => {
        onChange(withBuild(scenario, { combo }));
      }),
    },
    heavy: heavyField(context),
    ...stanceFields(context, stances),
  };
};
