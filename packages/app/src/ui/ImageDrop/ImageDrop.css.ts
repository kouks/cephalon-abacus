import { keyframes, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing, REDUCED_MOTION } from '../Control.css';

export const zone = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'center',
    gap: theme.space[3],
    padding: `${theme.space[3]} ${theme.space[3]} ${theme.space[3]} ${theme.space[4]}`,
    border: `1px dashed ${theme.color.line.control}`,
    borderRadius: theme.radius.lg,
    transition: `background-color ${theme.motion.fast} ease, border-color ${theme.motion.fast} ease`,
    selectors: {
      '&[data-drop-target]': {
        borderStyle: 'solid',
        borderColor: theme.color.accent.base,
        background: theme.color.accent.wash,
      },
    },
  },
]);

export const mark = style({
  display: 'flex',
  flex: 'none',
  color: theme.color.text.secondary,
  selectors: { [`${zone}[data-drop-target] &`]: { color: theme.color.accent.text } },
});

const spin = keyframes({ to: { transform: 'rotate(360deg)' } });

export const spinner = style([
  mark,
  {
    animation: `${spin} 0.8s linear infinite`,
    '@media': { [REDUCED_MOTION]: { animation: 'none' } },
  },
]);

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  flex: 1,
  minWidth: 0,
  lineHeight: '24px',
});

export const title = style({
  fontWeight: theme.weight.semibold,
  selectors: { [`${zone}[data-drop-target] &`]: { color: theme.color.accent.onWash } },
});

/** "with Ctrl + V, or drop it here", which wraps as a whole where the row is narrow. */
export const how = style({ color: theme.color.text.secondary, whiteSpace: 'nowrap' });

export const error = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: '6px',
  color: theme.color.feedback.danger,
  fontSize: theme.size.md,
  lineHeight: theme.leading.normal,
});
