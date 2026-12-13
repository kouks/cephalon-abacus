import type { Conditionals } from '@abacus/data/schema/conditionals';

import { defined } from '@/ui/props';

import type { Switched } from '../conditionals';
import {
  isNeverMet,
  stackNoun,
  startingStacks,
  triggerWords,
  withAll,
  withStacks,
} from '../conditionals';
import type { ConditionalListProps } from './ConditionalList';

const AIMING = 'Set by Aiming, in Combat and effort';
const NEVER_MET = 'kept all fight';

const notesOf = ({ trigger }: Switched) => {
  if (trigger === 'whileAiming') return { setBy: AIMING };
  return isNeverMet(trigger) ? { note: NEVER_MET } : {};
};

/** A module's rows together, where it first comes: the engine lists what effects require last. */
const bySource = (switches: readonly Switched[]) => {
  const firstOf = (id: string) => switches.findIndex(({ source }) => source.id === id);
  return [...switches].sort((a, b) => firstOf(a.source.id) - firstOf(b.source.id));
};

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
  const { conditionals, isAiming, onChange } = props;
  const switches = bySource(props.switches);
  return {
    rows: switches.map((switched) => ({
      key: `${switched.source.id} ${switched.trigger}`,
      name: switched.source.name,
      trigger: triggerWords(switched.trigger),
      stacks: startingStacks(switched, conditionals, isAiming),
      maxStacks: switched.maxStacks,
      ...defined({ noun: stackNoun(switched.trigger) }),
      onChange: (stacks: number) => {
        onChange(withStacks(conditionals, switched, stacks));
      },
      ...notesOf(switched),
    })),
    statusNotes: props.statusNotes ?? [],
    setStatuses: defined({ onPress: props.onSetStatuses }),
    isEmpty:
      switches.length === 0 &&
      props.holster === undefined &&
      (props.statusNotes ?? []).length === 0,
    allOn: allButton('on', props),
    allOff: allButton('off', props),
    killRate: props.killRate,
  };
};
