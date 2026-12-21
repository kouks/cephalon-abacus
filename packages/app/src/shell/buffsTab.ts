import type { Library } from '@abacus/data/load/library';
import { must } from '@abacus/data/assert';
import type { DamageType } from '@abacus/data/schema/damageType';
import type { Module } from '@abacus/data/schema/module';
import type { ModuleInstance } from '@abacus/data/schema/scenario';
import type { HitTrace } from '@abacus/engine';

import { choosesElement, DEFAULT_ELEMENT, reloadsByCast, weaponTagsOf } from '@/buffs/buffs';
import { patchedBuild } from '@/combat/combat';
import { type Switched, stackNoun, startingStacks, withStacks } from '@/conditions/conditionals';
import { defined } from '@/ui/props';

import { type Build, withBuffs } from './builds';
import type { ConditionsSectionProps } from './ConditionsSection/ConditionsSection';

const capitalised = (text: string) => `${text[0]?.toUpperCase() ?? ''}${text.slice(1)}`;

const weaponOf = ({ library, build }: ConditionsSectionProps) =>
  must(library.weapons.get(build.build.weaponId), 'The build’s weapon is in the library');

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

/**
 * The build with these buffs, reloading by a cast where asked and one of them is cast to reload:
 * Resupply (ABA-389).
 */
const withBuffsIn = (
  { library, build }: ConditionsSectionProps,
  buffs: readonly ModuleInstance[],
  isCast: boolean,
): Build => {
  const next = withBuffs(build, buffs);
  const casts = buffs.some(({ moduleId }) => {
    const module = library.modules.get(moduleId);
    return module !== undefined && reloadsByCast(module);
  });
  return {
    ...next,
    build: patchedBuild(next.build, { reloadByCast: (isCast && casts) || undefined }),
  };
};

/** Reloading by casting it, on its chip where a reload clears its extra hit: Resupply's. */
const reloadOf = (props: ConditionsSectionProps, module: Module) => {
  const buffs = props.build.buffs ?? [];
  return reloadsByCast(module)
    ? {
        label: `Reload using ${module.name}`,
        isSelected: props.build.build.reloadByCast === true,
        onChange: (isCast: boolean) => {
          props.onChange(withBuffsIn(props, buffs, isCast));
        },
      }
    : undefined;
};

/**
 * Each buff's chip, writing a new strength, element, its stacks, reloading by its cast or its
 * removal into the build.
 */
export const chipsOf = (props: ConditionsSectionProps, hit: HitTrace | undefined) => {
  const { library, build, onChange } = props;
  const buffs = build.buffs ?? [];
  const write = (next: typeof buffs) => {
    onChange(withBuffsIn(props, next, build.build.reloadByCast === true));
  };
  const replace = (buff: ModuleInstance, next: ModuleInstance) => {
    write(buffs.map((each) => (each === buff ? next : each)));
  };
  const tags = weaponTagsOf(weaponOf(props));
  return buffs.map((buff) => {
    const module = must(library.modules.get(buff.moduleId), 'A buff is in the library');
    return {
      key: buff.moduleId,
      module,
      tags,
      ...defined({
        abilityStrength: buff.abilityStrength,
        element: buff.element,
        reload: reloadOf(props, module),
        stacks: stacksOf(
          props,
          hit?.switches?.find(({ source }) => source.id === buff.moduleId),
        ),
      }),
      playerStrength: build.build.abilityStrength ?? 1,
      playerDuration: build.build.abilityDuration ?? 1,
      onStrengthChange: (abilityStrength: number | undefined) => {
        const { moduleId, rank, element } = buff;
        replace(buff, { moduleId, ...defined({ rank, element, abilityStrength }) });
      },
      onElementChange: (element: DamageType) => {
        replace(buff, { ...buff, element });
      },
      onRemove: () => {
        write(buffs.filter((each) => each !== buff));
      },
    };
  });
};

/** Whether two modules are of one exclusive group, which the game won't stack. */
const isExclusive = (library: Library, a: string, b: string) => {
  const group = library.modules.get(a)?.exclusiveGroup;
  return group !== undefined && library.modules.get(b)?.exclusiveGroup === group;
};

/**
 * Every buff that reaches the weapon, those in the fight ticked: a tick adds one after the others,
 * Resupply's with Viral (ABA-366) and reloading by its cast (ABA-389), and takes out the one it is a
 * choice with.
 */
export const pickerOf = (props: ConditionsSectionProps) => {
  const { library, build, onChange } = props;
  const buffs = build.buffs ?? [];
  const weapon = weaponOf(props);
  return {
    modules: [...library.modules.values()],
    weapon,
    added: buffs.map(({ moduleId }) => moduleId),
    onChange: (moduleId: string, isAdded: boolean) => {
      const others = buffs.filter(
        (each) =>
          each.moduleId !== moduleId && !(isAdded && isExclusive(library, moduleId, each.moduleId)),
      );
      const module = must(library.modules.get(moduleId), 'A buff is in the library');
      const added = { moduleId, ...(choosesElement(module) && { element: DEFAULT_ELEMENT }) };
      const isCast = build.build.reloadByCast === true || (isAdded && reloadsByCast(module));
      onChange(withBuffsIn(props, isAdded ? [...others, added] : others, isCast));
    },
  };
};
