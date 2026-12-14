import { aimingFields, incarnonField, sniperField } from '../combatFields';
import { meleeFields } from '../meleeFields';
import { stancesFor } from '../combat';
import type { CombatPanelProps } from './CombatPanel';

/** The fields the weapon has, each writing its change into the scenario. */
export const useCombatPanel = ({ scenario, weapon, stances, onChange }: CombatPanelProps) => {
  const context = { scenario, weapon, onChange };
  return {
    aiming: aimingFields(context),
    incarnon: incarnonField(context),
    melee: meleeFields(context, stancesFor(stances, weapon)),
    sniper: sniperField(context),
  };
};
