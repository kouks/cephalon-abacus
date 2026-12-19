import { FightTable } from '@/graphs/FightTable/FightTable';
import { ShareTable } from '@/graphs/ShareTable/ShareTable';
import type { enemiesOf } from '@/sample/enemies';
import { GroupMap } from '@/target/GroupMap/GroupMap';
import { subhead } from '@/ui/Band.css';

import { dealtHead as head, words } from '../GraphsView/GraphsView.css';
import * as styles from './EnemiesView.css';
import { useEnemiesView } from './EnemiesView.hooks';

export type EnemiesViewProps = {
  readonly enemies: NonNullable<ReturnType<typeof enemiesOf>>;
  /** Whose layout it is, where each run has its own: "Run 38". */
  readonly run?: string;
  /** Whether the other views show a part of the run: these numbers are of the whole of it. */
  readonly hasWindow?: boolean;
};

/**
 * A battle group as its run left it: where each enemy stood, each kind all told, and every enemy in
 * the order they died, what it took as the target and as splash, and what killed it. A press on a
 * mark or a row picks the enemy in both.
 */
export const EnemiesView = (props: EnemiesViewProps) => {
  const { layout, map, kinds, every } = useEnemiesView(props);
  return (
    <div className={styles.view}>
      <div className={styles.top}>
        <section className={styles.part} aria-labelledby={layout.headingId}>
          <div className={head}>
            <h3 id={layout.headingId} className={subhead}>
              Layout
            </h3>
            {layout.words !== undefined && <span className={words}>{layout.words}</span>}
          </div>
          <GroupMap {...map} />
        </section>
        <section className={styles.part} aria-labelledby={kinds.headingId}>
          <h3 id={kinds.headingId} className={subhead}>
            By kind
          </h3>
          <ShareTable {...kinds.table} />
        </section>
      </div>
      <section className={styles.part} aria-labelledby={every.headingId}>
        <div className={head}>
          <h3 id={every.headingId} className={subhead}>
            Every enemy
          </h3>
          <span className={words}>{every.words}</span>
        </div>
        <FightTable {...every.table} />
      </section>
    </div>
  );
};
