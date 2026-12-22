import { useEffect, useState } from 'react';

import { FEATURED_BUILDS } from '@/landing/featuredBuilds';

import { type Guide, GUIDES, keptArticle, loadArticle } from '../guides';

/**
 * The guide's article, at once where the page was made ahead of time, else once it loads; the
 * featured build it names; and the other guides.
 */
export const useGuidePage = ({ slug, build }: Guide) => {
  const [article, setArticle] = useState(() => keptArticle(slug));
  useEffect(() => {
    if (article === undefined) void loadArticle(slug).then(setArticle);
  }, [article, slug]);
  return {
    article,
    build: FEATURED_BUILDS.find(({ name }) => name === build),
    others: GUIDES.filter((other) => other.slug !== slug),
  };
};
