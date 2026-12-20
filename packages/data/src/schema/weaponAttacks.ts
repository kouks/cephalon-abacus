import type { z } from 'zod';

import type { Attack } from './attack';

type AttackLists = {
  readonly attacks: readonly Attack[];
  readonly incarnon?: { readonly attacks: readonly Attack[] };
  readonly melee?: {
    readonly slam?: string;
    readonly ranged?: string;
    readonly secondHeavy?: string;
  };
};

/** Attack ids are unique in a weapon, and its linked attacks, slam, ranged and second heavy name one. */
export const checkAttacks = (
  { attacks, incarnon, melee }: AttackLists,
  context: z.RefinementCtx,
) => {
  const all = [
    ...attacks.map((attack, index) => ({ attack, path: ['attacks', index] })),
    ...(incarnon?.attacks ?? []).map((attack, index) => ({
      attack,
      path: ['incarnon', 'attacks', index],
    })),
  ];
  const ids = all.map(({ attack }) => attack.id);
  const report = (path: (string | number)[], message: string) => {
    context.addIssue({ code: 'custom', path, message });
  };
  all.forEach(({ attack, path }, position) => {
    if (ids.indexOf(attack.id) !== position) {
      report([...path, 'id'], `Another attack of this weapon has the id "${attack.id}"`);
    }
    for (const [index, target] of (attack.linkedAttacks ?? []).entries()) {
      if (target !== attack.id && ids.includes(target)) continue;
      report([...path, 'linkedAttacks', index], `No other attack here has the id "${target}"`);
    }
  });
  for (const key of ['slam', 'ranged', 'secondHeavy'] as const) {
    const target = melee?.[key];
    if (target !== undefined && !ids.includes(target)) {
      report(['melee', key], `No attack here has the id "${target}"`);
    }
  }
};

/**
 * The attacks a player fires. The others are set off by one of these (a grenade's explosion),
 * thrown by a reload (the Catabolysts' grenade), swung in the weapon's own combo (Verdilac's wave), or
 * fired as kills charge them (the Sepulcrum's missiles).
 */
export const firedAttacks = (attacks: readonly Attack[]): readonly Attack[] => {
  const linked = new Set(attacks.flatMap(({ linkedAttacks = [] }) => linkedAttacks));
  return attacks.filter(
    ({ id, onReload, inCombo, volley }) =>
      !linked.has(id) && onReload !== true && inCombo !== true && volley === undefined,
  );
};
