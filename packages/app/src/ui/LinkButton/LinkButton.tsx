import type { ReactNode } from 'react';
import { Link } from 'react-aria-components';

import { button } from '../Button/Button.css';

export type LinkButtonProps = {
  readonly href: string;
  readonly children: ReactNode;
  readonly variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  /** `_blank` opens it in a new tab, which gets no opener or referrer. */
  readonly target?: '_blank';
};

/** A link that looks like a button: it goes somewhere, where a button does something. */
export const LinkButton = ({ href, children, variant = 'secondary', target }: LinkButtonProps) => (
  <Link href={href} className={button({ variant })} {...(target && { target, rel: 'noreferrer' })}>
    {children}
  </Link>
);
