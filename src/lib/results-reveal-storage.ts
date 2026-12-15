import 'expo-sqlite/localStorage/install';

export const resultsRevealStorage: Pick<Storage, 'getItem' | 'setItem'> | undefined =
  typeof localStorage === 'undefined' ? undefined : localStorage;
