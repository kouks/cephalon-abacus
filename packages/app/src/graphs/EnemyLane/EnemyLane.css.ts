import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** Its mark may reach past the plot's edge, where an enemy dies as the run ends. */
export const lane = style({ position: 'absolute', inset: 0 });

const stretch = style({ position: 'absolute', top: '50%', transform: 'translateY(-50%)' });

/** In splash's grey, as what reaches it while another is the target is. */
export const life = style([stretch, { height: '2px', background: theme.color.line.control }]);

/** In the target's grey. */
export const bar = style([
  stretch,
  {
    minWidth: '2px',
    height: '8px',
    borderRadius: theme.radius.sm,
    background: theme.color.text.secondary,
  },
]);

export const death = style({
  position: 'absolute',
  top: '50%',
  transform: 'translate(-50%, -50%)',
});
