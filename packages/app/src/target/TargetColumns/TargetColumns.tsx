import type { ReactNode } from 'react';

import type { Library } from '@abacus/data/load/library';
import { RadioGroup } from 'react-aria-components';

import { ScenarioOption } from '../ScenarioOption/ScenarioOption';
import { SearchList } from '../SearchList/SearchList';
import { StepColumns, type StepColumnsProps } from '../StepColumns/StepColumns';
import { TARGET_KINDS, type TargetPicks } from '../target';
import * as styles from './TargetColumns.css';
import { useTargetColumns } from './TargetColumns.hooks';

export type TargetColumnsProps = {
  readonly library: Library;
  readonly picks: TargetPicks;
  readonly onChange: (picks: TargetPicks) => void;
  /** Columns after its own, for the kind picked: Clem's stats. */
  readonly more?: StepColumnsProps['columns'];
  /** The last column, beside the steps: the target's setup, once it is picked. */
  readonly aside?: ReactNode;
};

/** The target dialog's walk: the kind of target, then for one enemy its faction and the enemy. */
export const TargetColumns = (props: TargetColumnsProps) => {
  const { kind, lists } = useTargetColumns(props);
  const kindColumn = {
    ...kind.column,
    content: (
      <RadioGroup
        aria-label="Target"
        className={styles.kinds}
        value={kind.value}
        onChange={kind.onChange}
      >
        {TARGET_KINDS.map((option) => (
          <ScenarioOption key={option.id} {...option} />
        ))}
      </RadioGroup>
    ),
  };
  const listColumns = lists.map(({ list, ...column }) => ({
    ...column,
    content: <SearchList {...list} />,
  }));
  return (
    <StepColumns
      columns={[kindColumn, ...listColumns, ...(props.more ?? [])]}
      aside={props.aside}
    />
  );
};
