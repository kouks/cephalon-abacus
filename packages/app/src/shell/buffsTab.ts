import type { Library } from '@abacus/data/load/library';
import { must } from '@abacus/data/assert';
import type { HitTrace } from '@abacus/engine';

import { type Switched, stackNoun, startingStacks, withStacks } from '@/conditions/conditionals';
import { defined } from '@/ui/props';

import { withBuffs } from './builds';
import type { ConditionsSectionProps } from './ConditionsSection/ConditionsSection';

const capitalised = (text: string) => `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;

/** The stacks a buff starts with, where it has a conditional: Vicious Bond's companion hits. */
const stacksOf = ({ build, onChange }: ConditionsSectionProps, switched: Switched | undefined) => {
  if (switched === undefined) return undefined;
  const { conditionals } = build.build;
  return {
    label: capitalised(stackNoun(switched.trigger) ?? 'stacks'),
    value: startingStacks(switched, conditionals, false),
    maxValue: switched.maxStacks,
    onChange: (stacks: number) => {
      const next = withStacks(conditionals, switched, stacks);
      onChange({ ...build, build: { ...build.build, conditionals: next } });
    },
  };
};

/** Each buff's chip, writing a new strength, its stacks or its removal into the build. */
export const chipsOf = (props: ConditionsSectionProps, hit: HitTrace | undefined) => {
  const { library, build, onChange } = props;
  const buffs = build.buffs ?? [];
  const write = (next: typeof buffs) => {
    onChange(withBuffs(build, next));
  };
  return buffs.map((buff) => ({
    key: buff.moduleId,
    module: must(library.modules.get(buff.moduleId), 'A buff is in the library'),
    ...defined({
      abilityStrength: buff.abilityStrength,
      stacks: stacksOf(
        props,
        hit?.switches?.find(({ source }) => source.id === buff.moduleId),
      ),
    }),
    playerStrength: build.build.abilityStrength ?? 1,
    onStrengthChange: (abilityStrength: number | undefined) => {
      const next = { moduleId: buff.moduleId, ...defined({ abilityStrength }) };
      write(buffs.map((each) => (each === buff ? next : each)));
    },
    onRemove: () => {
      write(buffs.filter((each) => each !== buff));
    },
  }));
};

/** Whether two modules are of one exclusive group, which the game won't stack. */
const isExclusive = (library: Library, a: string, b: string) => {
  const group = library.modules.get(a)?.exclusiveGroup;
  return group !== undefined && library.modules.get(b)?.exclusiveGroup === group;
};

/**
 * Every buff that reaches the weapon, those in the fight ticked: a tick adds one after the others,
 * and takes out the one it is a choice with.
 */
export const pickerOf = ({ library, build, onChange }: ConditionsSectionProps) => {
  const buffs = build.buffs ?? [];
  const weapon = must(
    library.weapons.get(build.build.weaponId),
    'The build’s weapon is in the library',
  );
  return {
    modules: [...library.modules.values()],
    slot: weapon.slot,
    added: buffs.map(({ moduleId }) => moduleId),
    onChange: (moduleId: string, isAdded: boolean) => {
      const others = buffs.filter(
        (each) =>
          each.moduleId !== moduleId && !(isAdded && isExclusive(library, moduleId, each.moduleId)),
      );
      onChange(withBuffs(build, isAdded ? [...others, { moduleId }] : others));
    },
  };
};
