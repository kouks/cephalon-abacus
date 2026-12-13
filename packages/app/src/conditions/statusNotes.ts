import type { Library } from '@abacus/data/load/library';
import type { Effect } from '@abacus/data/schema/effect';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { HitTrace } from '@abacus/engine';

import { effectGives } from '@/buffs/buffs';

/** What the game calls a status at its most, where it has a word: Cold's 10 stacks freeze. */
const AT_MOST: Readonly<Record<string, string>> = { freeze: 'Frozen' };

/** The damage type whose status's stacks on the target the effect reads, if it reads one. */
const ruleRead = (library: Library, { value }: Effect) =>
  typeof value === 'number'
    ? undefined
    : [...library.damageTypes.values()].find(({ id }) => value.times.includes(`stacksOf:${id}`));

/** Whether the hit inflicts the status itself, so the fight builds its stacks. */
const inflicts = (hit: HitTrace | undefined, status: string) =>
  hit !== undefined &&
  (hit.procs.some((proc) => proc.status === status) ||
    (hit.inflicted ?? []).some((each) => each.status === status));

/** "it needs 10, which is Frozen", or "+45% damage for each". */
const needWords = (effect: Effect, most: number | undefined, status: string) => {
  const over = typeof effect.value === 'number' ? undefined : effect.value.over;
  if (over === undefined) return `${effectGives(effect, 1)} for each`;
  const needs = over + 1;
  const atMost = needs === most ? `, which is ${AT_MOST[status] ?? 'its most'}` : '';
  return `it needs ${String(needs)}${atMost}`;
};

/** A module that reads a status's stacks on the target, the effect that does, and the type's rule. */
const readerOf = (library: Library, moduleId: string) => {
  const module = library.modules.get(moduleId);
  const effect = module?.effects.find((each) => ruleRead(library, each) !== undefined);
  const rule = effect === undefined ? undefined : ruleRead(library, effect);
  if (module === undefined || effect === undefined || rule?.proc === undefined) return undefined;
  return { module, effect, name: rule.name, status: rule.proc };
};

export type StatusNoteOptions = {
  readonly library: Library;
  readonly scenario: Scenario;
  /** The build's first hit, whose procs say which statuses the weapon inflicts. */
  readonly hit?: HitTrace;
};

/**
 * A note for each module in the build that counts a status's stacks on the target, where the weapon
 * doesn't inflict it, so they are the player's to set: "Melee Careen counts the target's Cold
 * stacks: it needs 10, which is Frozen. The target has none." (ABA-328).
 */
export const statusNotesOf = ({ library, scenario, hit }: StatusNoteOptions) =>
  scenario.build.modules.flatMap(({ moduleId }) => {
    const reader = readerOf(library, moduleId);
    if (reader === undefined || inflicts(hit, reader.status)) return [];
    const { module, effect, name, status } = reader;
    const stacking = library.statuses.get(status)?.stacking;
    const need = needWords(effect, stacking?.kind === 'capped' ? stacking.most : undefined, status);
    const has = String(scenario.enemy.statuses?.[status] ?? 'none');
    const text = `${module.name} counts the target's ${name} stacks: ${need}. The target has ${has}.`;
    return [{ key: module.id, text }];
  });
