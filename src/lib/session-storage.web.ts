export const authSessionStorage =
  typeof globalThis.localStorage === 'undefined' ? undefined : globalThis.localStorage;
