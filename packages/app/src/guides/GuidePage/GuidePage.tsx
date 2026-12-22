import { Link } from 'react-aria-components';

import type { FeaturedBuild } from '@/landing/featuredBuilds';
import { LandingHeader } from '@/landing/LandingHeader/LandingHeader';
import { Footer } from '@/shell/Footer/Footer';
import { Icon } from '@/ui/Icon/Icon';
import { LinkButton } from '@/ui/LinkButton/LinkButton';

import { GuideBuild } from '../GuideBuild/GuideBuild';
import { GuideList } from '../GuideList/GuideList';
import type { Article, Guide } from '../guides';
import { main, page, title } from '../Page.css';
import { prose } from '../Prose.css';
import * as styles from './GuidePage.css';
import { useGuidePage } from './GuidePage.hooks';

export type GuidePageProps = {
  readonly guide: Guide;
};

type TextProps = { readonly article: Article; readonly build: FeaturedBuild | undefined };

/** The article, made from its Markdown at build time, its build's card after the paragraph naming it. */
const Text = ({ article, build }: TextProps) => (
  <>
    <div className={prose} dangerouslySetInnerHTML={{ __html: article.before }} />
    {build !== undefined && <GuideBuild build={build} />}
    <div className={prose} dangerouslySetInnerHTML={{ __html: article.after }} />
  </>
);

/** A link to each of its sections, beside it where there's room. */
const Contents = ({ article }: { readonly article: Article }) => (
  <nav aria-label="Sections" className={styles.contents}>
    <ul className={styles.sections}>
      {article.sections.map((section) => (
        <li key={section.id}>
          <a href={`#${section.id}`} className={styles.section}>
            {section.title}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

/**
 * A guide (ABA-651), at `/guides/<slug>`, as the build serves it whole: the way back to the guides,
 * its title, the version it was checked against, its text with its build's card, its sections
 * beside it, and the other guides.
 */
export const GuidePage = ({ guide }: GuidePageProps) => {
  const { article, build, others } = useGuidePage(guide);
  return (
    <div className={page}>
      <LandingHeader>
        <LinkButton href="/">Open the app</LinkButton>
      </LandingHeader>
      <main className={main}>
        <div className={styles.columns}>
          <article className={styles.article}>
            <Link href="/guides" className={styles.back}>
              <Icon name="chevronLeft" />
              Guides
            </Link>
            <h1 className={title}>{guide.heading}</h1>
            <p className={styles.checked}>Checked against {guide.gameVersion}</p>
            {article !== undefined && <Text article={article} build={build} />}
          </article>
          {article !== undefined && <Contents article={article} />}
        </div>
        <GuideList id="more" title="More guides" guides={others} />
      </main>
      <Footer />
    </div>
  );
};
