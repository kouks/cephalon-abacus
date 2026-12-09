import { effortFields } from '../effortFields';
import type { EffortFieldsProps } from './EffortFields';

/** The fields, writing the scenario's aim and distance. */
export const useEffortFields = (props: EffortFieldsProps) => effortFields(props);
