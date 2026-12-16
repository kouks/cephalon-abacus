import { recipe } from '@vanilla-extract/recipes';

import { theme } from '@/theme/Theme.css';

import { focusRing, REDUCED_MOTION, TOUCH } from '../Control.css';

const DISABLED = '&[aria-disabled="true"]';

/** A button's look, which a link that acts as one takes too. */
export const button = recipe({
  base: [
    focusRing,
    {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.space[2],
      boxSizing: 'border-box',
      height: theme.control.md,
      padding: `0 ${theme.space[4]}`,
      border: '1px solid transparent',
      borderRadius: theme.radius.md,
      background: 'transparent',
      color: theme.color.text.primary,
      font: 'inherit',
      fontWeight: theme.weight.medium,
      textDecoration: 'none',
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      transition: `transform ${theme.motion.fast} ${theme.motion.ease}, background-color ${theme.motion.fast} ease`,
      selectors: {
        '&[data-pressed]': { transform: 'scale(0.97)' },
        [DISABLED]: {
          cursor: 'not-allowed',
          borderColor: theme.color.line.strong,
          background: 'transparent',
          color: theme.color.text.muted,
          transform: 'none',
        },
      },
      '@media': {
        [TOUCH]: { height: theme.control.lg },
        [REDUCED_MOTION]: { transition: 'none', transform: 'none' },
      },
    },
  ],
  variants: {
    variant: {
      primary: {
        background: theme.color.text.primary,
        color: theme.color.text.inverse,
        fontWeight: theme.weight.semibold,
        selectors: { '&[data-hovered]': { background: theme.color.text.secondary } },
      },
      secondary: {
        borderColor: theme.color.line.strong,
        selectors: { '&[data-hovered]': { background: theme.color.surface.hover } },
      },
      /** What can't be undone: "Replace build". */
      danger: {
        background: theme.color.feedback.danger,
        color: theme.color.text.inverse,
        fontWeight: theme.weight.semibold,
        selectors: { '&[data-hovered]': { background: theme.color.text.primary } },
      },
      /** A quiet one that deletes: muted, in the danger colour while hovered or focused (ABA-501). */
      bin: {
        color: theme.color.text.muted,
        selectors: {
          '&[data-hovered], &[data-focus-visible]': {
            background: theme.color.surface.danger,
            color: theme.color.feedback.danger,
          },
        },
      },
      ghost: {
        color: theme.color.text.secondary,
        selectors: {
          '&[aria-current]': {
            background: theme.color.surface.selected,
            boxShadow: `inset 0 0 0 1px ${theme.color.line.control}`,
            color: theme.color.text.primary,
          },
          '&[data-hovered]': {
            background: theme.color.surface.hover,
            color: theme.color.text.primary,
          },
        },
      },
    },
    /** A row of small controls, as the run's views have: 28px or 32px, still 44px to a finger. */
    size: {
      xs: {
        height: theme.control.xs,
        padding: `0 ${theme.space[3]} 0 ${theme.space[2]}`,
        fontSize: theme.size.md,
        '@media': { [TOUCH]: { height: theme.control.lg } },
      },
      sm: {
        height: theme.control.sm,
        padding: `0 ${theme.space[3]}`,
        fontSize: theme.size.md,
        '@media': { [TOUCH]: { height: theme.control.lg } },
      },
      md: {},
      lg: { height: theme.control.lg },
    },
    /** An icon alone is a square. */
    isIconOnly: { true: { padding: 0, width: theme.control.md }, false: {} },
  },
  compoundVariants: [
    { variants: { isIconOnly: true, size: 'lg' }, style: { width: theme.control.lg } },
    ...(['xs', 'sm'] as const).map((size) => ({
      variants: { isIconOnly: true, size },
      style: { width: theme.control[size], '@media': { [TOUCH]: { width: theme.control.lg } } },
    })),
  ],
  defaultVariants: { variant: 'secondary', size: 'md', isIconOnly: false },
});
