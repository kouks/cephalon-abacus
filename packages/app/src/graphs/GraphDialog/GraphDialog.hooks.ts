import { useId } from 'react';

/** The id that names the group of series by its heading. */
export const useGraphDialog = () => ({ seriesId: useId() });
