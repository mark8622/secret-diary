import { getAllEntries, openDatabase } from './diaryService';
import { getSetting, setSetting } from './settingsService';
import type { DiaryEntry } from '../types/diary';

interface BackupData {
  version: string;
  exportedAt: string;
  diary_entries: DiaryEntry[];
  settings: {
    passwordHash?: string;
    passwordSalt?: string;
    geminiApiKey?: string;
  };
}

/**
 * Triggers a browser file download of the diary and settings backup JSON.
 */
export async function exportBackup(): Promise<void> {
  const entries = await getAllEntries();
  const passwordHash = await getSetting<string>('passwordHash');
  const passwordSalt = await getSetting<string>('passwordSalt');
  const geminiApiKey = await getSetting<string>('geminiApiKey');

  const backup: BackupData = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    diary_entries: entries,
    settings: {
      passwordHash,
      passwordSalt,
      geminiApiKey
    }
  };

  const jsonString = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `diary_backup_${dateStr}.json`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  
  // Cleanup
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Parses and restores a JSON backup string into IndexedDB.
 * supports 'merge' (add new, overwrite identical IDs) or 'replace' (clear first, then write).
 */
export async function importBackup(jsonString: string, mode: 'merge' | 'replace'): Promise<{ count: number }> {
  let data: BackupData;
  try {
    data = JSON.parse(jsonString);
  } catch (err) {
    throw new Error('올바르지 않은 JSON 파일 형식입니다.');
  }

  // Validate format
  if (!data.diary_entries || !Array.isArray(data.diary_entries)) {
    throw new Error('백업 파일에 일기 데이터(diary_entries)가 포함되어 있지 않습니다.');
  }

  const db = await openDatabase();

  if (mode === 'replace') {
    // Clear existing
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(['diary_entries', 'app_settings'], 'readwrite');
      transaction.objectStore('diary_entries').clear();
      transaction.objectStore('app_settings').clear();
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  // Restore Settings (only if present in backup)
  if (data.settings) {
    if (data.settings.passwordHash) {
      await setSetting('passwordHash', data.settings.passwordHash);
    }
    if (data.settings.passwordSalt) {
      await setSetting('passwordSalt', data.settings.passwordSalt);
    }
    if (data.settings.geminiApiKey) {
      await setSetting('geminiApiKey', data.settings.geminiApiKey);
    }
  }

  // Restore Entries
  let count = 0;
  for (const entry of data.diary_entries) {
    // Validate entry structure
    if (!entry.id || !entry.date || !entry.body) continue;
    
    // Save entry directly to database (preserving timestamps)
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('diary_entries', 'readwrite');
      const store = transaction.objectStore('diary_entries');
      const request = store.put(entry);
      request.onsuccess = () => {
        count++;
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
  }

  return { count };
}
