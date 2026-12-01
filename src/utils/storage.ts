import { Platform } from 'react-native';

/**
 * Universal safe persistent storage wrapper
 * 1. react-native-mmkv (if natively linked in Dev Build / Production)
 * 2. @react-native-async-storage/async-storage (works out-of-the-box in Expo Go)
 * 3. localStorage on Web / in-memory Map fallback
 */

let mmkvInstance: any = null;
let asyncStorageModule: any = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { MMKV } = require('react-native-mmkv');
  if (MMKV) {
    mmkvInstance = new MMKV({ id: 'shoply-storage' });
  }
} catch {
  // MMKV unavailable in Expo Go
}

if (!mmkvInstance) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    asyncStorageModule = require('@react-native-async-storage/async-storage').default;
  } catch {
    // AsyncStorage unavailable
  }
}

const memoryStore = new Map<string, string>();

export const AppStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (mmkvInstance) {
        return mmkvInstance.getString(key) ?? null;
      }
      if (asyncStorageModule) {
        return await asyncStorageModule.getItem(key);
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return memoryStore.get(key) ?? null;
    } catch (err) {
      console.warn(`[AppStorage] Failed to read key "${key}":`, err);
      return memoryStore.get(key) ?? null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (mmkvInstance) {
        mmkvInstance.set(key, value);
        return;
      }
      if (asyncStorageModule) {
        await asyncStorageModule.setItem(key, value);
        return;
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return;
      }
      memoryStore.set(key, value);
    } catch (err) {
      console.warn(`[AppStorage] Failed to write key "${key}":`, err);
      memoryStore.set(key, value);
    }
  },

  async removeItem(key: string): Promise<void> {
    try {
      if (mmkvInstance) {
        mmkvInstance.delete(key);
        return;
      }
      if (asyncStorageModule) {
        await asyncStorageModule.removeItem(key);
        return;
      }
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return;
      }
      memoryStore.delete(key);
    } catch (err) {
      console.warn(`[AppStorage] Failed to remove key "${key}":`, err);
      memoryStore.delete(key);
    }
  },
};

/**
 * Zustand State Storage Adapter (supports both sync MMKV & async AsyncStorage)
 */
export const zustandStorage = {
  getItem: (name: string): Promise<string | null> => AppStorage.getItem(name),
  setItem: (name: string, value: string): Promise<void> => AppStorage.setItem(name, value),
  removeItem: (name: string): Promise<void> => AppStorage.removeItem(name),
};
