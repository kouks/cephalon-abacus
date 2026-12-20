import type { Loadout } from '@/build/loadout';
import type { Conditional, Source } from '@/build/types';
import { isPerShot } from '@/timeline/firstShot';
import type { Fought } from '@/timeline/fight';
import type { Setup } from '@/timeline/fighting';
import { isEarning } from '@/timeline/switches';

import type { Step } from './steps';

/** What is on without earning stacks: a conditional as the scenario sets it, or a buff (ABA-427). */
export type Held = {
  /** The conditional's key, or the buff's id. */
  readonly key: string;
  readonly source: Source;
  readonly most: number;
  readonly steps: readonly Step[];
};

type Fighter = { readonly loadout: Loadout; readonly setup: Setup | undefined };

/**
 * The conditionals the fight leaves as set, where they are on: not those it sets shot by shot, what
 * another requires alone (Argon Scope's aiming), or a form's while the fight turns the form on.
 */
const heldConditionals = (conditionals: readonly Conditional[], { loadout, setup }: Fighter) =>
  conditionals.filter((each) => {
    const { source, trigger, stacks } = each;
    if (stacks <= 0 || isEarning(each) || isPerShot(each)) return false;
    if (trigger === 'incarnonFormActive' && setup?.incarnon !== undefined) return false;
    return loadout.collected.effects.some(
      (effect) => effect.source.id === source.id && effect.condition?.trigger === trigger,
    );
  });

/**
 * What was on all fight: each held conditional at its stacks, then each buff without a conditional
 * of its own. Resupply's extra hits end at the first reload, unless casting it is the reload.
 */
export const heldIn = ({ happened }: Fought, fighter: Fighter): readonly Held[] => {
  const { loadout, setup } = fighter;
  const { collected } = loadout;
  const conditionals = setup?.switching?.conditionals ?? collected.conditionals;
  const reload = happened.find(({ kind }) => kind === 'reloadStart');
  const ended =
    reload === undefined || setup?.castReload !== undefined ? [] : [{ t: reload.at, value: 0 }];
  return [
    ...heldConditionals(conditionals, fighter).map(({ key, source, maxStacks, stacks }) => ({
      key,
      source,
      most: maxStacks,
      steps: [{ t: 0, value: stacks }],
    })),
    ...collected.buffs
      .filter(({ id }) => conditionals.every(({ source }) => source.id !== id))
      .map(({ id, name, untilReload }) => ({
        key: id,
        source: { id, name },
        most: 1,
        steps: [{ t: 0, value: 1 }, ...(untilReload === true ? ended : [])],
      })),
  ];
};
