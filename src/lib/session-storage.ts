import * as SecureStore from 'expo-secure-store';
import 'expo-sqlite/localStorage/install';

import { createChunkedStorage, type AsyncKeyValueStore } from '@/lib/chunked-storage';

const secureStore: AsyncKeyValueStore = {
  getItem: (key) => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  deleteItem: (key) => SecureStore.deleteItemAsync(key),
};

const storage = createChunkedStorage(secureStore);

function readLegacy(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function removeLegacy(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {}
}

export const authSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const value = await storage.getItem(key);
    if (value !== null) {
      return value;
    }

    const legacy = readLegacy(key);
    if (legacy === null) {
      return null;
    }

    try {
      await storage.setItem(key, legacy);
      removeLegacy(key);
    } catch {
      // Keep the old copy if secure storage cannot save the session yet.
    }

    return legacy;
  },

  setItem: (key: string, value: string): Promise<void> => storage.setItem(key, value),

  async removeItem(key: string): Promise<void> {
    removeLegacy(key);
    await storage.removeItem(key);
  },
};
