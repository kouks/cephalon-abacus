import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { library } from '@/testing/library';
import { lancerFight, resultsOf } from '@/testing/results';

import { RunSection, type RunSectionProps } from './RunSection';

const { result, fight } = resultsOf(lancerFight);

const isUpdating = (flags: Partial<RunSectionProps>) => {
  const { unmount } = render(
    <RunSection
      library={library}
      scenario={lancerFight}
      reply={{ status: 'evaluated', result }}
      fight={fight}
      onChange={vi.fn()}
      onRerun={vi.fn()}
      onTargetChange={vi.fn()}
      onShowWarnings={vi.fn()}
      onShowLeftOut={vi.fn()}
      {...flags}
    />,
  );
  const busy = screen.getByText('DoT DPS').closest('[aria-busy="true"]') !== null;
  unmount();
  return busy;
};

it('marks the results Updating while their fight is to come, not while it waits for Run', () => {
  expect(isUpdating({})).toBe(false);
  expect(isUpdating({ isStale: true })).toBe(true);
  expect(isUpdating({ isFightStale: true })).toBe(true);
  expect(isUpdating({ isFightStale: true, isFightOutOfDate: true })).toBe(false);
});
