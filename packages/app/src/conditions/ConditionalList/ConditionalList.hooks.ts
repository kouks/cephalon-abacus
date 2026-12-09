import type { Conditionals } from '@abacus/data/schema/conditionals';

import type { Switched } from '../conditionals';
import { isNeverMet, startingStacks, triggerWords, withAll, withStacks } from '../conditionals';
import type { ConditionalListProps } from './ConditionalList';

const AIMING = 'Set by Aiming, under Combat';
const NEVER_MET = 'The fight never meets this: it keeps these';

const notesOf = ({ trigger }: Switched) => {
  if (trigger === 'whileAiming') return { disabledReason: AIMING };
  return isNeverMet(trigger) ? { description: NEVER_MET } : {};
};

/** A module's rows together, where it first comes: the engine lists what effects require last. */
const bySource = (switches: readonly Switched[]) => {
  const firstOf = (id: string) => switches.findIndex(({ source }) => source.id === id);
  return [...switches].sort((a, b) => firstOf(a.source.id) - firstOf(b.source.id));
};

/** A module of several triggers says what it does once, on its first row. */
const isFirstOf = (switches: readonly Switched[], index: number) =>
  switches.findIndex(({ source }) => source.id === switches[index]?.source.id) === index;

/** Why a button that sets them all does nothing: they already start that way. */
const isAll = (all: Conditionals['all'], { all: now, overrides }: Conditionals) =>
  now === all && overrides.length === 0;

const allButton = (all: Conditionals['all'], props: ConditionalListProps) =>
  isAll(all, props.conditionals)
    ? { disabledReason: `They all start ${all} already` }
    : {
        onPress: () => {
          props.onChange(withAll(all));
        },
      };

/** A row for each conditional, at the stacks it starts with, and buttons that set them all. */
export const useConditionalList = (props: ConditionalListProps) => {
  const { conditionals, isAiming, linesOf, onChange } = props;
  const switches = bySource(props.switches);
  return {
    rows: switches.map((switched, index) => ({
      key: `${switched.source.id} ${switched.trigger}`,
      name: switched.source.name,
      trigger: triggerWords(switched.trigger),
      stacks: startingStacks(switched, conditionals, isAiming),
      maxStacks: switched.maxStacks,
      lines: isFirstOf(switches, index) ? linesOf(switched.source.id) : [],
      onChange: (stacks: number) => {
        onChange(withStacks(conditionals, switched, stacks));
      },
      ...notesOf(switched),
    })),
    allOn: allButton('on', props),
    allOff: allButton('off', props),
  };
};
