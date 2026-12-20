import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

import { keepLink } from '../sharing';
import { linkOf } from '../shareLink';
import type { SharedLinkProps } from './SharedLink';

/**
 * Reads the link in the address by the library, keeps what it carries, its items loaded by the engine first, and
 * says when the build screen can start.
 */
export const useSharedLink = ({ engine }: SharedLinkProps) => {
  const { hash } = useLocation();
  const [isKept, setKept] = useState(false);
  useEffect(() => {
    // Strict mode runs this twice: only the last read keeps the link, so its builds come once.
    let isCurrent = true;
    const read = engine.library().then((library) => linkOf(hash, library));
    void read.then(async (link) => {
      if (!isCurrent) return;
      await keepLink(link, { engine });
      setKept(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [hash, engine]);
  return { isKept };
};
