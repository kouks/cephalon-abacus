import { brokenFields, levelFields, modifierFields, statusFields } from '../enemyFields';
import type { EnemyFieldsProps } from './EnemyFields';

/** Each group of fields, writing the scenario's enemy. */
export const useEnemyFields = (props: EnemyFieldsProps) => ({
  level: levelFields(props),
  statuses: statusFields(props),
  broken: brokenFields(props),
  modifiers: modifierFields(props),
});
