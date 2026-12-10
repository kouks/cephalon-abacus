import { brokenFields, levelField, modifierFields, statusFields } from '../enemyFields';
import type { EnemyFieldsProps } from './EnemyFields';

/** Each group of fields, writing the scenario's enemy. */
export const useEnemyFields = (props: EnemyFieldsProps) => ({
  level: levelField(props),
  statuses: statusFields(props),
  broken: brokenFields(props),
  modifiers: modifierFields(props),
});
