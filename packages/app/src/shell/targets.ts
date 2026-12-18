import type { Scenario } from '@abacus/data/schema/scenario';

/** What a tab fights, its own since ABA-585: the enemy, where the shots go, and how far. */
export type Target = Pick<Scenario, 'enemy' | 'aim' | 'distance'>;

/** The target of a scenario, or of the settings the tabs share. */
export const targetOf = ({ enemy, aim, distance }: Target): Target => ({ enemy, aim, distance });
