import 'expo-sqlite/localStorage/install';

export const authStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage;
