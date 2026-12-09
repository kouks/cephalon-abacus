type Defined<T> = { [K in keyof T]?: Exclude<T[K], undefined> };

/**
 * The props that have a value, to pass on to a React Aria component: with
 * `exactOptionalPropertyTypes`, an optional prop can't be passed `undefined`.
 */
export const defined = <T extends object>(props: T): Defined<T> =>
  Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== undefined),
  ) as Defined<T>;
