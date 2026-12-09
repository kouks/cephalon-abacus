import type { Warning } from '@abacus/engine';

import type { NameOf } from '@/format/warnings';

import * as styles from './Notices.css';
import { useNotices } from './Notices.hooks';

export type NoticesProps = {
  readonly warnings: readonly Warning[];
  /** Names for the ids the warnings carry, from the library. */
  readonly nameOf?: NameOf;
};

type Notice = ReturnType<typeof useNotices>['problems'][number];

const List = ({
  title,
  notices,
  isProblem,
}: {
  title: string;
  notices: readonly Notice[];
  isProblem: boolean;
}) => (
  <section>
    <h3 className={styles.heading}>{title}</h3>
    <ul className={styles.list}>
      {notices.map((notice) => (
        <li
          key={notice.key}
          className={isProblem ? `${styles.item} ${styles.problem}` : styles.item}
        >
          <span>
            {notice.sentence}
            <span className={styles.code}>{notice.code}</span>
          </span>
        </li>
      ))}
    </ul>
  </section>
);

/** What the engine warned of: what in the build doesn't work as written, then what it leaves out. */
export const Notices = (props: NoticesProps) => {
  const { problems, leftOut, isEmpty } = useNotices(props);
  if (isEmpty)
    return <p className={styles.none}>Nothing to warn of: the build works as written.</p>;
  return (
    <div className={styles.notices}>
      {problems.length > 0 && <List title="Check the build" notices={problems} isProblem />}
      {leftOut.length > 0 && (
        <List title="Left out of the numbers" notices={leftOut} isProblem={false} />
      )}
    </div>
  );
};
