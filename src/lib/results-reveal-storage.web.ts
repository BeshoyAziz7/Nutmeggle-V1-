export const resultsRevealStorage: Pick<Storage, 'getItem' | 'setItem'> | undefined =
  typeof globalThis.localStorage === 'undefined' ? undefined : globalThis.localStorage;
