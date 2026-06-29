import { openDatabase } from './diaryService';

/**
 * Fetch a single setting value from IndexedDB by key.
 */
export async function getSetting<T>(key: string): Promise<T | undefined> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('app_settings', 'readonly');
    const store = transaction.objectStore('app_settings');
    const request = store.get(key);

    request.onsuccess = () => {
      resolve(request.result as T | undefined);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Write a setting value to IndexedDB by key.
 */
export async function setSetting<T>(key: string, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('app_settings', 'readwrite');
    const store = transaction.objectStore('app_settings');
    const request = store.put(value, key);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Checks if a login password has already been configured (checks if passwordHash exists).
 */
export async function isPasswordSet(): Promise<boolean> {
  const hash = await getSetting<string>('passwordHash');
  return hash !== undefined && hash !== '';
}

/**
 * Retrieve the saved password hash and its salt.
 */
export async function getPasswordInfo(): Promise<{ hash: string; salt: string } | null> {
  const hash = await getSetting<string>('passwordHash');
  const salt = await getSetting<string>('passwordSalt');
  if (!hash || !salt) return null;
  return { hash, salt };
}

/**
 * Save the password hash and salt.
 */
export async function setPasswordInfo(hash: string, salt: string): Promise<void> {
  await setSetting<string>('passwordHash', hash);
  await setSetting<string>('passwordSalt', salt);
}

/**
 * Retrieve the Gemini API key.
 */
export async function getGeminiApiKey(): Promise<string | undefined> {
  return await getSetting<string>('geminiApiKey');
}

/**
 * Save the Gemini API key.
 */
export async function setGeminiApiKey(key: string): Promise<void> {
  await setSetting<string>('geminiApiKey', key);
}

/**
 * Retrieve the UI theme ('light' or 'dark'). Defaults to 'dark' for premium aesthetics.
 */
export async function getTheme(): Promise<'light' | 'dark'> {
  const theme = await getSetting<'light' | 'dark'>('theme');
  return theme || 'dark';
}

/**
 * Save the UI theme ('light' or 'dark').
 */
export async function setTheme(theme: 'light' | 'dark'): Promise<void> {
  await setSetting<'light' | 'dark'>('theme', theme);
}

/**
 * Reset all data (clear diaries and settings) except the theme.
 */
export async function resetDatabase(): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(['diary_entries', 'app_settings'], 'readwrite');
    
    const diaryStore = transaction.objectStore('diary_entries');
    diaryStore.clear();

    const settingsStore = transaction.objectStore('app_settings');
    settingsStore.clear();

    transaction.oncomplete = () => {
      // Re-save theme as dark by default after reset
      setTheme('dark').then(resolve).catch(reject);
    };

    transaction.onerror = () => {
      reject(transaction.error);
    };
  });
}
