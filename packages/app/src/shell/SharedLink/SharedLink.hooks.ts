import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';

import { keepLink } from '../sharing';
import { linkOf } from '../shareLink';

/** Reads the link in the address, keeps what it carries, and says when the build screen can start. */
export const useSharedLink = () => {
  const { hash } = useLocation();
  const [isKept, setKept] = useState(false);
  useEffect(() => {
    // Strict mode runs this twice: only the last read keeps the link, so its builds come once.
    let isCurrent = true;
    void linkOf(hash).then((link) => {
      if (!isCurrent) return;
      keepLink(link);
      setKept(true);
    });
    return () => {
      isCurrent = false;
    };
  }, [hash]);
  return { isKept };
};
