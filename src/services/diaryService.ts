import type { DiaryEntry } from '../types/diary';
import { extractKeywords } from '../utils/keywordUtils';

const DB_NAME = 'LocalDiaryDB';
const DB_VERSION = 1;

/**
 * Helper to open the local IndexedDB database.
 */
export function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error(`Database open failed: ${request.error?.message}`));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = () => {
      const db = request.result;
      
      // Store for diaries
      if (!db.objectStoreNames.contains('diary_entries')) {
        const diaryStore = db.createObjectStore('diary_entries', { keyPath: 'id' });
        diaryStore.createIndex('date', 'date', { unique: false });
      }
      
      // Store for settings (simple key-value)
      if (!db.objectStoreNames.contains('app_settings')) {
        db.createObjectStore('app_settings');
      }
    };
  });
}

/**
 * Fetch all diary entries from the database, sorted by date (descending) and updatedAt.
 */
export async function getAllEntries(): Promise<DiaryEntry[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('diary_entries', 'readonly');
    const store = transaction.objectStore('diary_entries');
    const request = store.getAll();

    request.onsuccess = () => {
      const entries = request.result as DiaryEntry[];
      // Sort: latest date first; if dates match, sort by createdAt/updatedAt
      entries.sort((a, b) => {
        if (a.date !== b.date) {
          return b.date.localeCompare(a.date);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
      resolve(entries);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Fetch diary entries that fall within a specific date range (inclusive).
 * startDate and endDate are formatted as YYYY-MM-DD.
 */
export async function getEntriesByDateRange(startDate: string, endDate: string): Promise<DiaryEntry[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('diary_entries', 'readonly');
    const store = transaction.objectStore('diary_entries');
    const index = store.index('date');
    
    // IDBKeyRange.bound is inclusive by default
    const range = IDBKeyRange.bound(startDate, endDate);
    const request = index.getAll(range);

    request.onsuccess = () => {
      const entries = request.result as DiaryEntry[];
      entries.sort((a, b) => b.date.localeCompare(a.date));
      resolve(entries);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Fetch diary entries written on a specific date.
 */
export async function getEntriesByDate(date: string): Promise<DiaryEntry[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('diary_entries', 'readonly');
    const store = transaction.objectStore('diary_entries');
    const index = store.index('date');
    const request = index.getAll(IDBKeyRange.only(date));

    request.onsuccess = () => {
      const entries = request.result as DiaryEntry[];
      entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      resolve(entries);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Fetch a single diary entry by ID.
 */
export async function getEntryById(id: string): Promise<DiaryEntry | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('diary_entries', 'readonly');
    const store = transaction.objectStore('diary_entries');
    const request = store.get(id);

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Save a diary entry (inserts if new, updates if ID exists).
 * Automatically handles title placeholders, timestamps, and keyword extraction.
 */
export async function saveEntry(
  entry: Omit<DiaryEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: string; updatedAt?: string }
): Promise<DiaryEntry> {
  const db = await openDatabase();
  
  // Title fallback
  let title = entry.title.trim();
  const body = entry.body.trim();
  
  if (!body) {
    throw new Error('본문이 비어있어 저장할 수 없습니다.');
  }

  if (!title) {
    const firstLine = body.split('\n')[0].trim().slice(0, 20);
    title = firstLine || '제목 없음';
  }

  // Automatic keyword extraction
  const keywords = extractKeywords(title, body);

  const now = new Date().toISOString();
  
  let finalEntry: DiaryEntry;

  if (!entry.id) {
    // Generate UUID if it's a new entry
    const id = window.crypto.randomUUID ? window.crypto.randomUUID() : `diary_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    finalEntry = {
      ...entry,
      id,
      title,
      body,
      keywords,
      createdAt: entry.createdAt || now,
      updatedAt: now
    };
  } else {
    // Look up existing entry to retain createdAt
    const existing = await getEntryById(entry.id);
    finalEntry = {
      ...entry,
      id: entry.id,
      title,
      body,
      keywords,
      createdAt: existing ? existing.createdAt : (entry.createdAt || now),
      updatedAt: now
    };
  }

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('diary_entries', 'readwrite');
    const store = transaction.objectStore('diary_entries');
    const request = store.put(finalEntry);

    request.onsuccess = () => {
      resolve(finalEntry);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Delete a diary entry by ID.
 */
export async function deleteEntry(id: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('diary_entries', 'readwrite');
    const store = transaction.objectStore('diary_entries');
    const request = store.delete(id);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

/**
 * Search diary entries by title, body, or keywords (case-insensitive text search).
 */
export async function searchEntries(query: string): Promise<DiaryEntry[]> {
  const allEntries = await getAllEntries();
  const normalizedQuery = query.toLowerCase().trim();
  
  if (!normalizedQuery) {
    return allEntries;
  }

  return allEntries.filter(entry => {
    const titleMatch = entry.title.toLowerCase().includes(normalizedQuery);
    const bodyMatch = entry.body.toLowerCase().includes(normalizedQuery);
    const keywordMatch = entry.keywords?.some(kw => kw.toLowerCase().includes(normalizedQuery)) || false;
    const moodMatch = entry.mood?.toLowerCase().includes(normalizedQuery) || false;
    const dateMatch = entry.date.includes(normalizedQuery);
    
    return titleMatch || bodyMatch || keywordMatch || moodMatch || dateMatch;
  });
}
