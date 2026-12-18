/** Everything in the theme but colour: the same for every theme (ABA-175). */
export const tokens = {
  space: {
    0: '0',
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    5: '20px',
    6: '24px',
    8: '32px',
    10: '40px',
  },
  radius: { sm: '3px', md: '5px', lg: '6px', card: '7px' },
  font: {
    body: 'Saira, system-ui, sans-serif',
    display: "'Saira Semi Condensed', Saira, system-ui, sans-serif",
  },
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
  /** Each size with its line height, from captions to the DPS headline. */
  size: {
    xs: '11px',
    sm: '12px',
    md: '13px',
    base: '14px',
    lg: '18px',
    xl: '22px',
    xxl: '28px',
    hero: '40px',
    giant: '52px',
  },
  leading: { tight: '1', snug: '1.2', normal: '1.45' },
  tracking: { normal: '0', caps: '0.03em' },
  /** Control heights: 44px is the least a touch target may be on phones. */
  control: { xs: '28px', sm: '32px', md: '40px', lg: '44px' },
  focus: { width: '2px', offset: '2px' },
  motion: { fast: '160ms', slow: '300ms', ease: 'cubic-bezier(0.23, 1, 0.32, 1)' },
};

/**
 * How far a number being worked out fades (ABA-462): out to this opacity and back, text and all, as
 * far as it stays readable on every mod card's material (`contrast.test.ts`).
 */
export const PENDING_FADE = 0.75;
