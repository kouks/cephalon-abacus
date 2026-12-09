import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing } from '../Control.css';

export const zone = style([
  focusRing,
  {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.space[3],
    padding: `${theme.space[6]} ${theme.space[4]}`,
    border: `1px dashed ${theme.color.line.control}`,
    borderRadius: theme.radius.lg,
    textAlign: 'center',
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

export const title = style({ fontWeight: theme.weight.semibold });

export const how = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.space[2],
  color: theme.color.text.secondary,
});

export const error = style({ color: theme.color.feedback.danger });
