import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import type { Engine } from '@/engine/connectEngine';

import { FightPanel } from './FightPanel';

const engineWith = (simulate: Engine['simulate']): Engine => ({
  catalog: () => Promise.resolve({ weapons: [], targets: [] }),
  library: () => new Promise(() => undefined),
  keptLibrary: () => undefined,
  onLibrary: () => () => undefined,
  userFiles: () => new Promise(() => undefined),
  evaluate: () => Promise.resolve(undefined),
  gains: () => Promise.resolve(undefined),
  simulate,
  sampleRun: () => Promise.resolve(undefined),
  keptFight: () => undefined,
});

it("says what is wrong with a scenario that isn't JSON, and doesn't fight", async () => {
  const simulate = vi.fn<Engine['simulate']>(() => Promise.resolve(undefined));
  render(<FightPanel engine={engineWith(simulate)} text="{ not json" />);

  await userEvent.click(screen.getByRole('button', { name: 'Run the fight' }));

  expect(screen.getByRole('listitem').textContent).not.toBe('');
  expect(simulate).not.toHaveBeenCalled();
});
