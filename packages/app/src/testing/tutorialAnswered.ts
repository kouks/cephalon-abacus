import { beforeEach } from 'vitest';

import { saveTutorial } from '@/tutorial/storedTutorial';
import { NOT_STARTED } from '@/tutorial/tutorial';

/**
 * Imported by a test of the build screen: the tutorial's offer has its answer, as it is a dialog
 * over the screen until then.
 */
beforeEach(() => {
  saveTutorial(localStorage, NOT_STARTED);
});
