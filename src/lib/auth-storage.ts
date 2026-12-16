// Local preference flags only. Supabase session tokens live in session-storage.ts.
import 'expo-sqlite/localStorage/install';

export const authStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage;
