import type { Factor } from '@abacus/engine';

import type { NameOf } from '@/format/warnings';
import { GraphTable } from '@/graphs/GraphTable/GraphTable';
import { Disclosure } from '@/ui/Disclosure/Disclosure';

import * as styles from './FactorList.css';
import { useFactorList } from './FactorList.hooks';

export type FactorListProps = {
  readonly caption: string;
  /** In the order of the chain, as the trace has them. */
  readonly factors: readonly Factor[];
  readonly nameOf: NameOf;
};

/** Each factor, its value and the modules that made it; those at 1x folded away. */
export const FactorList = (props: FactorListProps) => {
  const { columns, shown, folded } = useFactorList(props);
  return (
    <div className={styles.list}>
      <GraphTable caption={props.caption} columns={columns} rows={shown} isFolded={false} />
      {folded.rows.length > 0 && (
        <Disclosure title={folded.title}>
          <GraphTable
            caption={folded.title}
            columns={columns}
            rows={folded.rows}
            isFolded={false}
          />
        </Disclosure>
      )}
    </div>
  );
};
