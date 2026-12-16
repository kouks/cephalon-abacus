import type { Conditionals, ConditionalState } from '@abacus/data/schema/conditionals';
import type { Condition, Trigger } from '@abacus/data/schema/condition';
import { NEVER_MET } from '@abacus/data/schema/neverMet';

import type { Collected, CollectedEffect, Conditional, Source, Switched, Warning } from './types';

export const conditionalKey = (sourceId: string, trigger: Trigger) => `${sourceId} ${trigger}`;

/** The condition that switches an effect. `always` is no condition. */
export const switchOf = ({ condition }: CollectedEffect): Condition | undefined =>
  condition?.trigger === 'always' ? undefined : condition;

const startingStacks = (state: ConditionalState, max: number) => {
  if (state === 'on') return max;
  return state === 'off' ? 0 : Math.min(state.stacks, max);
};

type Found = { readonly source: Source; readonly condition: Condition };

/**
 * Stacks a trigger resets, on something the fight meets: only a fight builds them, as Secondary
 * Enervate's (Pavel, ABA-412). Those the scenario sets start as set: Magus Aggress's.
 */
const isEmptyAtStart = ({ trigger, stacks }: Condition) =>
  stacks?.resetOn !== undefined && !NEVER_MET.has(trigger);

type Setting = { readonly settings: Conditionals; readonly isAiming: boolean };

/**
 * How a switch is set: aiming sets `whileAiming`, and the rest are as set by hand, else as `all`,
 * but those whose stacks only a fight builds start at none.
 */
const stateOf = (
  { source, condition }: Found,
  { settings, isAiming }: Setting,
): ConditionalState => {
  const { trigger } = condition;
  if (trigger === 'whileAiming') return isAiming ? 'on' : 'off';
  const override = settings.overrides.find(
    (entry) => entry.sourceId === source.id && entry.trigger === trigger,
  );
  return override?.state ?? (isEmptyAtStart(condition) ? 'off' : settings.all);
};

const switchOne = (found: Found, settings: Conditionals, isAiming: boolean): Conditional => {
  const { source, condition } = found;
  const { trigger } = condition;
  const state = stateOf(found, { settings, isAiming });
  const maxStacks = condition.stacks?.max ?? 1;
  const key = conditionalKey(source.id, trigger);
  const stacks = startingStacks(state, maxStacks);
  const stacking = condition.stacks === undefined ? {} : { stacking: condition.stacks };
  const empty = isEmptyAtStart(condition) ? { startsEmpty: true } : {};
  return { key, source, trigger, state, maxStacks, stacks, ...stacking, ...empty };
};

const warnStacks = (conditionals: readonly Conditional[]): readonly Warning[] =>
  conditionals.flatMap(({ source, trigger, state, maxStacks: max }) =>
    typeof state === 'object' && state.stacks > max
      ? [{ code: 'stacksAboveMax', sourceId: source.id, trigger, stacks: state.stacks, max }]
      : [],
  );

const warnUnused = (
  conditionals: readonly Conditional[],
  { overrides }: Conditionals,
): readonly Warning[] => {
  const keys = new Set(conditionals.map(({ key }) => key));
  // The build's `aiming` sets every `whileAiming` switch (ABA-55).
  return overrides
    .filter(
      ({ sourceId, trigger }) =>
        trigger === 'whileAiming' || !keys.has(conditionalKey(sourceId, trigger)),
    )
    .map(({ sourceId, trigger }) => ({ code: 'unusedOverride', sourceId, trigger }));
};

const ownSwitch = (effect: CollectedEffect): readonly Found[] => {
  const condition = switchOf(effect);
  return condition === undefined ? [] : [{ source: effect.source, condition }];
};

/** What an effect requires is a switch too. It doesn't stack. */
const requiredSwitches = (effect: CollectedEffect): readonly Found[] =>
  ownSwitch(effect).flatMap(({ source, condition: { requires = [], target } }) =>
    requires.map((trigger) => ({ source, condition: { trigger, target } })),
  );

/** Every switch in the build, as it is set, with `whileAiming` on while the build aims. */
export const findConditionals = (
  effects: readonly CollectedEffect[],
  settings: Conditionals,
  isAiming: boolean,
) => {
  const found = new Map<string, Conditional>();
  for (const entry of [...effects.flatMap(ownSwitch), ...effects.flatMap(requiredSwitches)]) {
    const conditional = switchOne(entry, settings, isAiming);
    if (!found.has(conditional.key)) found.set(conditional.key, conditional);
  }
  const conditionals = [...found.values()];
  return {
    conditionals,
    warnings: [...warnStacks(conditionals), ...warnUnused(conditionals, settings)],
  };
};

/** Each switch, at the stacks of a moment, for the trace (BIBLE §13). */
export const switchesAt = (
  { conditionals }: Pick<Collected, 'conditionals'>,
  stacks: ReadonlyMap<string, number>,
): readonly Switched[] =>
  conditionals.map(({ key, source, trigger, maxStacks, startsEmpty: empty }) => ({
    source,
    trigger,
    stacks: stacks.get(key) ?? 0,
    maxStacks,
    ...(empty === undefined ? {} : { startsEmpty: empty }),
  }));
