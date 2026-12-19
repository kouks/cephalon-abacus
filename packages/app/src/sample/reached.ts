import { theme } from '@/theme/Theme.css';

/** What a group's fight reached, as its parts are named and coloured: the target, and every other enemy. */
export const REACHED = [
  { id: 'asTarget', label: 'The target', color: theme.color.text.secondary },
  { id: 'splash', label: 'Splash', color: theme.color.line.control },
] as const;
