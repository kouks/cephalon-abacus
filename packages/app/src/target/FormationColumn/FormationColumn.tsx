import { RadioGroup } from 'react-aria-components';

import { Stepper } from '@/ui/Stepper/Stepper';

import { FormationPicture } from '../FormationPicture/FormationPicture';
import { FORMATION_ROWS } from '../formations';
import type { GroupContext } from '../group';
import { ScenarioOption } from '../ScenarioOption/ScenarioOption';
import * as styles from './FormationColumn.css';
import { useFormationColumn } from './FormationColumn.hooks';

export type FormationColumnProps = GroupContext;

/** How a battle group stands, each formation with its picture, and how many enemies it has. */
export const FormationColumn = (props: FormationColumnProps) => {
  const { formation, count } = useFormationColumn(props);
  return (
    <div className={styles.column}>
      <RadioGroup aria-label="Formation" {...formation}>
        {FORMATION_ROWS.map((row) => (
          <ScenarioOption
            key={row.id}
            {...row}
            picture={<FormationPicture formation={row.id} library={props.library} />}
          />
        ))}
      </RadioGroup>
      <div className={styles.count}>
        <Stepper {...count} />
      </div>
    </div>
  );
};
