import { useEffect } from 'react';
import { useHref, useLocation, useNavigate } from 'react-router';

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

/** A scheme, as an absolute URL starts: `https:`, `mailto:`. */
const ABSOLUTE = /^[a-z][a-z\d+.-]*:/i;

/** The router's href for a path in the app; an absolute URL, as the footer's, as it is. */
const useRoutedHref = (href: string) => {
  const routed = useHref(href);
  return ABSOLUTE.test(href) ? href : routed;
};

/** The router's navigate and href, which React Aria's links call, and the weapon the first build is of. */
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
    useHref: useRoutedHref,
    weapon,
    handleStart: ({ id, name }: Weapon) => void navigate('/build', { state: { id, name } }),
  };
};
