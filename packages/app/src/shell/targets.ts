import type { Scenario } from '@abacus/data/schema/scenario';

import { defined } from '@/ui/props';

/** What a tab fights, its own since ABA-585: the enemy or the battle group, where the shots go, and how far. */
export type Target = Pick<Scenario, 'enemy' | 'aim' | 'distance' | 'group'>;

/** The target of a scenario, or of the settings the tabs share. */
export const targetOf = ({ enemy, aim, distance, group }: Target): Target => ({
  enemy,
  aim,
  distance,
  ...defined({ group }),
});

/** Settings against this target: one without a battle group takes theirs off (ABA-593). */
export const withTarget = (
  settings: Omit<Scenario, 'build'>,
  target: Target,
): Omit<Scenario, 'build'> => {
  const { group, ...rest } = { ...settings, group: undefined, ...target };
  return { ...rest, ...defined({ group }) };
};
