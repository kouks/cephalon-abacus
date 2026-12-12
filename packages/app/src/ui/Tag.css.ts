import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A word that what is shown is off, filled in the warning accent: "Out of date" (ABA-321). */
export const warningTag = style({
  flex: 'none',
  padding: `0 ${theme.space[2]}`,
  borderRadius: theme.radius.sm,
  background: theme.color.feedback.warning,
  color: theme.color.text.inverse,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.medium,
  whiteSpace: 'nowrap',
});
