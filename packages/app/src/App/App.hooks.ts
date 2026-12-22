import { useEffect } from 'react';
import { useHref, useLocation, useNavigate } from 'react-router';

import { object, string } from 'zod';

import type { Weapon } from '@abacus/data/schema/weapon';

import type { Started } from '@/shell/savedBuilds';

const pickedSchema = object({ id: string(), name: string(), label: string().exactOptional() });

/**
 * The weapon the landing page picked, and the name typed (ABA-488), as the history entry keeps
 * them: checked, as a reload brings them back.
 */
const pickedIn = (state: unknown): Started | undefined => {
  const picked = pickedSchema.safeParse(state);
  return picked.success ? picked.data : undefined;
};

/** A scheme, as an absolute URL starts: `https:`, `mailto:`. */
const ABSOLUTE = /^[a-z][a-z\d+.-]*:/i;

/** The router's href for a path in the app; an absolute URL, as the footer's, as it is. */
const useRoutedHref = (href: string) => {
  const routed = useHref(href);
  return ABSOLUTE.test(href) ? href : routed;
};

/**
 * A guide's address: the build serves its page whole, with its own title and description, and no
 * script (ABA-651), so a link to one loads it rather than the app drawing it.
 */
const GUIDE = /^\/guides(?:\/|$)/;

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
    navigate: (path: string) => {
      if (GUIDE.test(path)) window.location.assign(path);
      else void navigate(path);
    },
    useHref: useRoutedHref,
    weapon,
    handleStart: ({ id, name }: Weapon, label: string) =>
      void navigate('/build', { state: { id, name, label } }),
  };
};
