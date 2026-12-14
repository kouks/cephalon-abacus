import { aimingFields, incarnonField, sniperField } from '../combatFields';
import type { CombatPanelProps } from './CombatPanel';

/** The fields the gun has, each writing its change into the scenario. */
export const useCombatPanel = ({ scenario, weapon, onChange }: CombatPanelProps) => {
  const context = { scenario, weapon, onChange };
  return {
    aiming: aimingFields(context),
    incarnon: incarnonField(context),
    sniper: sniperField(context),
  };
};
