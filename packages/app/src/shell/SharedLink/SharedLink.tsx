import { Navigate } from 'react-router';

import { Loading } from '@/ui/Loading/Loading';

import { useSharedLink } from './SharedLink.hooks';

/**
 * A shared link, at `/share` with the builds in its hash: once they are kept beside the player's,
 * the build screen, which starts on them. The address it leaves holds no link, so a reload or
 * Back doesn't add its builds again.
 */
export const SharedLink = () => {
  const { isKept } = useSharedLink();
  return isKept ? (
    <Navigate to="/build" replace />
  ) : (
    <main>
      <Loading label="Opening the link" />
    </main>
  );
};
