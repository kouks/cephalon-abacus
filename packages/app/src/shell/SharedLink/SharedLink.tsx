import { Navigate } from 'react-router';

import type { Engine } from '@/engine/connectEngine';
import { Loading } from '@/ui/Loading/Loading';

import { useSharedLink } from './SharedLink.hooks';

export type SharedLinkProps = {
  /** Loads the user's items the link carries, before the build screen asks for its library. */
  readonly engine: Pick<Engine, 'userFiles'>;
};

/**
 * A shared link, at `/share` with the builds in its hash: once they are kept beside the player's,
 * the build screen, which starts on them. The address it leaves holds no link, so a reload or
 * Back doesn't add its builds again.
 */
export const SharedLink = (props: SharedLinkProps) => {
  const { isKept } = useSharedLink(props);
  return isKept ? (
    <Navigate to="/build" replace />
  ) : (
    <main>
      <Loading label="Opening the link" />
    </main>
  );
};
