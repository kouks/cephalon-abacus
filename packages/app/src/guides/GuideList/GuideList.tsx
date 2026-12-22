import { Link } from 'react-aria-components';

import { type Guide, GUIDES } from '../guides';
import * as styles from './GuideList.css';

export type GuideListProps = {
  /** The heading's id, which names the section. */
  readonly id: string;
  readonly title: string;
  /** All of them, but where some are given. */
  readonly guides?: readonly Guide[];
  /** The page's own list, under its `h1`, as at `/guides`; otherwise a row under a rule. */
  readonly isPage?: boolean;
};

/**
 * Guides by their short names, each over its blurb (ABA-651): the landing page's row, the more
 * guides under one, and the guides' own page.
 */
export const GuideList = ({ id, title, guides = GUIDES, isPage = false }: GuideListProps) => {
  const Heading = isPage ? 'h1' : 'h2';
  return (
    <section aria-labelledby={id} className={styles.section}>
      <div className={isPage ? undefined : styles.rule}>
        <Heading id={id} className={isPage ? styles.title : styles.heading}>
          {title}
        </Heading>
        <ul className={styles.list}>
          {guides.map(({ slug, short, blurb }) => (
            <li key={slug} className={styles.item}>
              <Link href={`/guides/${slug}`} className={styles.link}>
                {short}
              </Link>
              <span className={styles.blurb}>{blurb}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
