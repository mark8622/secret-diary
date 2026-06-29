import React from 'react';
import { BookOpen, Calendar, HelpCircle, AlertCircle, Smile, Meh, Frown, Coffee, Flame } from 'lucide-react';
import type { DiaryEntry } from '../types/diary';
import { formatDate } from '../utils/dateUtils';

interface DiaryListProps {
  entries: DiaryEntry[];
  activeEntryId: string | null;
  onSelectEntry: (entry: DiaryEntry) => void;
}

const MOOD_ICONS: Record<string, { icon: any; color: string }> = {
  '좋음': { icon: Smile, color: 'var(--accent-emerald)' },
  '보통': { icon: Meh, color: 'var(--accent-cyan)' },
  '나쁨': { icon: Frown, color: 'var(--accent-rose)' },
  '피곤': { icon: Coffee, color: 'var(--accent-purple)' },
  '화남': { icon: Flame, color: 'var(--accent-rose)' },
  '불안': { icon: AlertCircle, color: 'var(--accent-amber)' },
};

export const DiaryList: React.FC<DiaryListProps> = ({
  entries,
  activeEntryId,
  onSelectEntry
}) => {

  const getMoodConfig = (mood?: string) => {
    if (!mood) return { icon: HelpCircle, color: 'var(--text-muted)' };
    return MOOD_ICONS[mood] || { icon: HelpCircle, color: 'var(--text-muted)' };
  };

  const getBodyPreview = (body: string): string => {
    // Replace newlines with spaces for a single-line preview
    const cleanBody = body.replace(/\s+/g, ' ').trim();
    if (cleanBody.length > 40) {
      return cleanBody.slice(0, 40) + '...';
    }
    return cleanBody;
  };

  if (entries.length === 0) {
    return (
      <div style={styles.emptyContainer}>
        <BookOpen size={36} color="var(--text-muted)" style={{ marginBottom: '12px', opacity: 0.5 }} />
        <p style={styles.emptyText}>작성된 일기가 없습니다.</p>
        <span style={styles.emptySubtext}>날짜를 변경하거나 새 일기를 작성해 보세요.</span>
      </div>
    );
  }

  return (
    <div style={styles.listContainer}>
      <h3 className="section-title" style={{ fontSize: '11px', marginBottom: '10px' }}>
        목록 ({entries.length}개)
      </h3>
      <div style={styles.scrollArea}>
        {entries.map((entry) => {
          const isActive = entry.id === activeEntryId;
          const moodConfig = getMoodConfig(entry.mood);
          const MoodIcon = moodConfig.icon;

          return (
            <div
              key={entry.id}
              onClick={() => onSelectEntry(entry)}
              className="glass-panel"
              style={{
                ...styles.itemCard,
                backgroundColor: isActive ? 'var(--bg-tertiary)' : 'var(--bg-glass)',
                borderColor: isActive ? 'var(--accent-purple)' : 'var(--border-glass)',
                boxShadow: isActive ? 'var(--accent-glow)' : 'var(--shadow-sm)',
              }}
            >
              <div style={styles.cardHeader}>
                <span style={styles.dateLabel}>
                  <Calendar size={12} style={{ marginRight: '4px' }} />
                  {formatDate(entry.date)}
                </span>
                
                {entry.mood && (
                  <span 
                    style={{ 
                      ...styles.moodIndicator, 
                      color: moodConfig.color,
                      backgroundColor: `${moodConfig.color}18` 
                    }}
                  >
                    <MoodIcon size={12} />
                    {entry.mood}
                  </span>
                )}
              </div>
              
              <h4 style={styles.cardTitle}>{entry.title || '제목 없음'}</h4>
              <p style={styles.cardPreview}>{getBodyPreview(entry.body)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  listContainer: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    overflow: 'hidden',
  },
  scrollArea: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    overflowY: 'auto',
    flex: 1,
    paddingRight: '4px',
  },
  itemCard: {
    padding: '12px 14px',
    cursor: 'pointer',
    borderRadius: 'var(--radius-md)',
    borderWidth: '1px',
    borderStyle: 'solid',
    transition: 'all var(--transition-fast)',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '6px',
  },
  dateLabel: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  moodIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '3px',
    fontSize: '10px',
    fontWeight: '700',
    padding: '2px 6px',
    borderRadius: 'var(--radius-full)',
  },
  cardTitle: {
    fontSize: '14px',
    fontWeight: '600',
    color: 'var(--text-primary)',
    marginBottom: '4px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  cardPreview: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
  },
  emptyContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '32px 16px',
    textAlign: 'center',
    flex: 1,
  },
  emptyText: {
    fontSize: '13px',
    fontWeight: '500',
    color: 'var(--text-secondary)',
  },
  emptySubtext: {
    fontSize: '11px',
    color: 'var(--text-muted)',
    marginTop: '4px',
  },
};
export default DiaryList;
