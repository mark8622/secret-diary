export interface DiaryEntry {
  id: string;
  date: string;        // YYYY-MM-DD
  title: string;
  body: string;
  mood?: string;       // 좋음, 보통, 나쁨, 피곤, 화남, 불안
  keywords?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  passwordHash: string;
  passwordSalt: string; // Base64 representation of the PBKDF2 salt
  geminiApiKey?: string;
  theme: 'light' | 'dark';
}

export interface DiaryStats {
  totalCount: number;
  thisMonthCount: number;
  moodCounts: Record<string, number>;
}

declare global {
  interface Window {
    api?: {
      exitApp: () => void;
    };
  }
}

