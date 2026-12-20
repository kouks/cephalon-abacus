import type { Source } from '@/build/types';

import type { Context, Fighting } from './fighting';
import type { Handled } from './reached';
import { splashed } from './splash';
import type { Strike } from './strikes';

/** A cloud a dead enemy left, dealing its damage again: Contagion Cloud's, each second (ABA-642). */
export type Cloud = {
  readonly kind: 'cloud';
  readonly at: number;
  readonly strikes: readonly Strike[];
  readonly source: Source;
};

/** The later hits of what a dead enemy left, where it lasts: each on those in it by then. */
export const cloudsOf = ({ strikes, at, source }: Omit<Cloud, 'kind'>): readonly Cloud[] => {
  const { count, every } = strikes[0]?.built.attack.repeats ?? { count: 1, every: 0 };
  return Array.from({ length: count - 1 }, (_, index) => ({
    kind: 'cloud',
    at: at + (index + 1) * every,
    strikes,
    source,
  }));
};

/** A cloud on the enemies alive in it. It is no shot: it meets no trigger and fills no gauge. */
export const onCloud = (
  context: Context,
  state: Fighting,
  cloud: Cloud & { readonly enemy: number },
): Handled => splashed(context, { state, next: [] }, { ...cloud, weight: 1, isQuiet: true });
