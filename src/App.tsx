import { useState, useEffect } from 'react';
import { Settings, Moon, Sun, BookHeart } from 'lucide-react';
import { LockScreen } from './components/LockScreen';
import { DiaryEditor } from './components/DiaryEditor';
import { DiaryList } from './components/DiaryList';
import { CalendarPanel } from './components/CalendarPanel';
import { SearchBar } from './components/SearchBar';
import { AiPanel } from './components/AiPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { StatsPanel } from './components/StatsPanel';

import type { DiaryEntry } from './types/diary';
import { getAllEntries } from './services/diaryService';
import { getTheme, setTheme as saveTheme, getGeminiApiKey } from './services/settingsService';
import { getTodayDateString } from './utils/dateUtils';

function App() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [activeEntry, setActiveEntry] = useState<DiaryEntry | null>(null);
  
  const [allEntries, setAllEntries] = useState<DiaryEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);

  // Initialize and load database configuration
  useEffect(() => {
    loadSettingsAndData();
  }, []);

  const loadSettingsAndData = async () => {
    try {
      // 1. Load theme
      const currentTheme = await getTheme();
      setTheme(currentTheme);
      if (currentTheme === 'light') {
        document.body.classList.add('light');
      } else {
        document.body.classList.remove('light');
      }

      // 2. Load API Key
      const key = await getGeminiApiKey();
      setGeminiApiKey(key || '');

      // 3. Load Diary entries
      const entries = await getAllEntries();
      setAllEntries(entries);
      
      // Auto-select today's entry if it exists
      const todayEntry = entries.find(e => e.date === getTodayDateString());
      if (todayEntry) {
        setActiveEntry(todayEntry);
      }
    } catch (err) {
      console.error('Failed to load initial data:', err);
    }
  };

  const handleReloadData = async () => {
    try {
      const entries = await getAllEntries();
      setAllEntries(entries);
      
      // Refresh active entry if it still exists, otherwise clear
      if (activeEntry) {
        const refreshed = entries.find(e => e.id === activeEntry.id);
        setActiveEntry(refreshed || null);
      }
      
      const key = await getGeminiApiKey();
      setGeminiApiKey(key || '');
    } catch (err) {
      console.error(err);
    }
  };

  const toggleTheme = async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    await saveTheme(nextTheme);
    if (nextTheme === 'light') {
      document.body.classList.add('light');
    } else {
      document.body.classList.remove('light');
    }
  };

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setSearchQuery(''); // Clear search query when selecting date to show list of that date
    
    // Check if there is an entry on this date and load it
    const entryOnDate = allEntries.find(e => e.date === date);
    if (entryOnDate) {
      setActiveEntry(entryOnDate);
    } else {
      setActiveEntry(null); // Clear editor for a new entry on that date
    }
  };

  const handleSelectEntry = (entry: DiaryEntry) => {
    setActiveEntry(entry);
    setSelectedDate(entry.date);
  };

  const handleSaveDiary = async (saved: DiaryEntry) => {
    // Reload entries
    const entries = await getAllEntries();
    setAllEntries(entries);
    setActiveEntry(saved);
  };

  const handleDeleteDiary = async (_deletedId: string) => {
    // Reload entries
    const entries = await getAllEntries();
    setAllEntries(entries);
    setActiveEntry(null);
  };

  const handleNewDiary = () => {
    setActiveEntry(null);
  };

  // Compute written dates list for calendar dots
  const writtenDates = allEntries.map(e => e.date);

  // Filter entries to display in list based on search bar OR calendar date
  const filteredEntries = searchQuery.trim()
    ? allEntries.filter((entry) => {
        const query = searchQuery.toLowerCase().trim();
        return (
          entry.title.toLowerCase().includes(query) ||
          entry.body.toLowerCase().includes(query) ||
          entry.mood?.toLowerCase().includes(query) ||
          entry.keywords?.some((kw) => kw.toLowerCase().includes(query))
        );
      })
    : allEntries.filter((entry) => entry.date === selectedDate);

  if (!isUnlocked) {
    return <LockScreen onUnlock={() => setIsUnlocked(true)} />;
  }

  return (
    <div className="app-container anim-fade-in">
      {/* Top Header Row */}
      <header className="app-header">
        <div className="logo-section">
          <BookHeart size={22} color="var(--accent-purple)" />
          <h1 className="logo-text">로컬 AI 일기장</h1>
        </div>

        <div style={{ flex: 0.5, maxWidth: '480px', margin: '0 20px' }}>
          <SearchBar value={searchQuery} onChange={setSearchQuery} />
        </div>

        <div className="header-actions">
          <button
            onClick={toggleTheme}
            className="btn-icon"
            title={theme === 'dark' ? '라이트 모드' : '다크 모드'}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          
          <button
            onClick={() => setShowSettings(true)}
            className="btn-icon"
            title="설정 및 백업"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Main Grid: Sidebar + Editor Canvas */}
      <div className="app-workspace">
        <aside className="app-sidebar">
          <div className="sidebar-scroll">
            
            {/* Calendar */}
            <div className="glass-panel" style={{ padding: '14px 16px' }}>
              <CalendarPanel
                selectedDate={selectedDate}
                onSelectDate={handleSelectDate}
                writtenDates={writtenDates}
              />
            </div>
            
            {/* Diary List */}
            <DiaryList
              entries={filteredEntries}
              activeEntryId={activeEntry?.id || null}
              onSelectEntry={handleSelectEntry}
            />

            {/* Statistics */}
            <StatsPanel entries={allEntries} />
          </div>
        </aside>

        {/* Editor Area */}
        <main className="app-editor-area">
          <DiaryEditor
            activeEntry={activeEntry}
            selectedDate={selectedDate}
            onSave={handleSaveDiary}
            onDelete={handleDeleteDiary}
            onNew={handleNewDiary}
          />
        </main>
      </div>

      {/* Bottom Area: AI Panel */}
      <div className="app-ai-panel">
        <AiPanel apiKey={geminiApiKey} />
      </div>

      {/* Settings Modal Overlay */}
      {showSettings && (
        <SettingsPanel
          apiKey={geminiApiKey}
          onSaveKey={(key) => {
            setGeminiApiKey(key);
            handleReloadData();
          }}
          onBackupRestoreComplete={() => {
            handleReloadData();
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

export default App;
