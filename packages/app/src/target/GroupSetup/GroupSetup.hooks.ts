import { defined } from '@/ui/props';

import { groupFields } from '../groupFields';
import type { GroupSetupProps } from './GroupSetup';

/** The group's fields, and its map once it adds up, with the radius of density targeting around the first target. */
export const useGroupSetup = (props: GroupSetupProps) => {
  const { layout } = props;
  const fields = groupFields(props);
  return {
    ...fields,
    map: layout && { layout, ...defined({ radius: fields.radius?.value }) },
  };
};
