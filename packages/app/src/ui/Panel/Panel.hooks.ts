import { useId } from 'react';

/** The heading names the section, so a screen reader's landmarks list it by its title. */
export const usePanel = () => ({ headingId: useId() });
