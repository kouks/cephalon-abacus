import type { Trigger } from '@abacus/data/schema/condition';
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
import type { PlayerReader } from '../playerReaders';
import type { ConditionalListProps } from './ConditionalList';

const AIMING = 'Set by Aiming, in Combat and effort';
const CHIP = 'Set on its chip, in Buffs and debuffs';
const NEVER_MET = 'kept all fight';

type IsSpent = NonNullable<ConditionalListProps['isSpent']>;

type Noting = {
  readonly isSpent: IsSpent;
  readonly buffIds: readonly string[];
  /** The triggers held otherwise that the fight meets: casts at a rate, a melee weapon's kills. */
  readonly met: readonly Trigger[];
  /** What spends the stacks: a shot, or a melee weapon's swing (ABA-384). */
  readonly shot: string;
};

const notesOf = (switched: Switched, { isSpent, buffIds, met, shot }: Noting) => {
  if (switched.trigger === 'whileAiming') return { setBy: AIMING };
  if (buffIds.includes(switched.source.id)) return { setBy: CHIP };
  if (met.includes(switched.trigger) || !isNeverMet(switched.trigger)) return {};
  return { note: isSpent(switched) ? `the next ${shot} spends them` : NEVER_MET };
};

/** The triggers the fight meets though it holds them otherwise (ABA-341, ABA-608). */
const metIn = ({ castRate, hasMeleeKills }: ConditionalListProps): readonly Trigger[] => [
  ...((castRate?.value ?? 0) > 0 ? (['onAbilityCast'] as const) : []),
  ...(hasMeleeKills === true ? (['onMeleeKill'] as const) : []),
];

/** The stats a module reads, on its row. */
const readerParts = (reader: PlayerReader | undefined) =>
  reader === undefined ? {} : { fields: reader.fields, ...defined({ playerNote: reader.note }) };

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

/**
 * A row for each conditional, at the stacks it starts with, the stats its module reads on its
 * first; then a row for each module that reads them with no conditional.
 */
const rowsOf = (props: ConditionalListProps, switches: readonly Switched[]) => {
  const { conditionals, isAiming, onChange, readers = [], isSpent = () => false } = props;
  const noting = {
    isSpent,
    buffIds: props.buffIds ?? [],
    met: metIn(props),
    shot: props.shot ?? 'shot',
  };
  const readerOf = (id: string) => readers.find(({ moduleId }) => moduleId === id);
  const isFirst = (id: string, index: number) =>
    switches.findIndex(({ source }) => source.id === id) === index;
  const switchRows = switches.map((switched, index) => ({
    key: `${switched.source.id} ${switched.trigger}`,
    name: switched.source.name,
    trigger: triggerWords(switched.trigger),
    stacks: startingStacks(switched, conditionals, isAiming),
    maxStacks: switched.maxStacks,
    ...defined({ noun: stackNoun(switched.trigger) }),
    onChange: (stacks: number) => {
      onChange(withStacks(conditionals, switched, stacks));
    },
    ...notesOf(switched, noting),
    ...(isFirst(switched.source.id, index) ? readerParts(readerOf(switched.source.id)) : {}),
  }));
  const readerRows = readers
    .filter(({ moduleId }) => switches.every(({ source }) => source.id !== moduleId))
    .map((reader) => ({
      key: reader.moduleId,
      name: reader.name,
      trigger: reader.reads,
      ...readerParts(reader),
    }));
  return [...switchRows, ...readerRows];
};

/** A row for each conditional, at the stacks it starts with, and buttons that set them all. */
export const useConditionalList = (props: ConditionalListProps) => {
  const switches = bySource(props.switches);
  const rows = rowsOf(props, switches);
  return {
    rows,
    hasSwitches: switches.length > 0,
    statusNotes: props.statusNotes ?? [],
    setStatuses: defined({ onPress: props.onSetStatuses }),
    isEmpty:
      rows.length === 0 && props.holster === undefined && (props.statusNotes ?? []).length === 0,
    allOn: allButton('on', props),
    allOff: allButton('off', props),
    rates: [props.killRate, props.castRate].filter((rate) => rate !== undefined),
  };
};
