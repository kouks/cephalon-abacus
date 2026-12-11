import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';

import type { Weapon } from '@abacus/data/schema/weapon';

type Picked = Pick<Weapon, 'id' | 'name'>;

/** The weapon the landing page picked, as the history entry keeps it: checked, as a reload brings it back. */
const pickedIn = (state: unknown): Picked | undefined =>
  typeof state === 'object' &&
  state !== null &&
  'id' in state &&
  'name' in state &&
  typeof state.id === 'string' &&
  typeof state.name === 'string'
    ? { id: state.id, name: state.name }
    : undefined;

/** The router's navigate, which React Aria's links call, and the weapon the first build is of. */
export const useApp = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { pathname } = location;
  const state: unknown = location.state;
  const weapon = pickedIn(state);
  useEffect(() => {
    // The build screen started on it and kept it; a reload starts on what it kept.
    if (weapon !== undefined) void navigate(pathname, { replace: true });
  }, [weapon, navigate, pathname]);
  return {
    // React Aria wants a navigate that returns nothing; the router's may return a promise of nothing.
    navigate: (path: string) => void navigate(path),
    weapon,
    handleStart: ({ id, name }: Weapon) => void navigate('/build', { state: { id, name } }),
  };
};
