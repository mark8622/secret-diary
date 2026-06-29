import React from 'react';
import { BarChart3, BookOpen, CalendarHeart, Sparkles } from 'lucide-react';
import type { DiaryEntry } from '../types/diary';

interface StatsPanelProps {
  entries: DiaryEntry[];
}

const MOOD_COLORS: Record<string, string> = {
  '좋음': 'var(--accent-emerald)',
  '보통': 'var(--accent-cyan)',
  '나쁨': 'var(--accent-rose)',
  '피곤': 'var(--accent-purple)',
  '화남': 'var(--accent-rose)',
  '불안': 'var(--accent-amber)'
};

export const StatsPanel: React.FC<StatsPanelProps> = ({ entries }) => {
  const totalCount = entries.length;

  // Calculate current month entries count
  const currentMonthStr = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();

  const thisMonthCount = entries.filter((e) => e.date.startsWith(currentMonthStr)).length;

  // Calculate mood counts
  const moodCounts: Record<string, number> = {
    '좋음': 0,
    '보통': 0,
    '나쁨': 0,
    '피곤': 0,
    '화남': 0,
    '불안': 0,
  };

  let assignedMoodsCount = 0;
  entries.forEach((e) => {
    if (e.mood && moodCounts[e.mood] !== undefined) {
      moodCounts[e.mood]++;
      assignedMoodsCount++;
    }
  });

  return (
    <div style={styles.statsContainer}>
      <h4 className="section-title" style={{ fontSize: '11px', marginBottom: '10px' }}>
        일기 통계
      </h4>
      
      {/* Counters Grid */}
      <div style={styles.grid}>
        <div className="glass-panel" style={styles.card}>
          <div style={styles.cardHeader}>
            <BookOpen size={16} color="var(--accent-cyan)" />
            <span style={styles.cardLabel}>총 일기 수</span>
          </div>
          <span style={styles.cardVal}>{totalCount}개</span>
        </div>

        <div className="glass-panel" style={styles.card}>
          <div style={styles.cardHeader}>
            <CalendarHeart size={16} color="var(--accent-purple)" />
            <span style={styles.cardLabel}>이번 달 작성</span>
          </div>
          <span style={styles.cardVal}>{thisMonthCount}개</span>
        </div>
      </div>

      {/* Mood Distribution */}
      {totalCount > 0 && assignedMoodsCount > 0 ? (
        <div className="glass-panel" style={styles.moodSection}>
          <div style={styles.moodHeader}>
            <BarChart3 size={15} color="var(--accent-cyan)" />
            <span style={styles.moodTitle}>감정 분포</span>
          </div>
          
          <div style={styles.moodList}>
            {Object.entries(moodCounts)
              .filter(([_, count]) => count > 0)
              .sort(([_, countA], [__, countB]) => countB - countA)
              .map(([mood, count]) => {
                const percentage = Math.round((count / assignedMoodsCount) * 100);
                const color = MOOD_COLORS[mood] || 'var(--text-muted)';
                return (
                  <div key={mood} style={styles.moodItem}>
                    <div style={styles.moodTextRow}>
                      <span style={styles.moodLabel}>{mood}</span>
                      <span style={styles.moodPercent}>
                        {count}회 ({percentage}%)
                      </span>
                    </div>
                    <div style={styles.progressBarBg}>
                      <div
                        style={{
                          ...styles.progressBarFill,
                          width: `${percentage}%`,
                          backgroundColor: color,
                          boxShadow: `0 0 8px ${color}50`
                        }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      ) : (
        <div className="glass-panel" style={styles.moodEmpty}>
          <Sparkles size={14} color="var(--text-muted)" />
          <span>감정이 표시된 일기가 없습니다.</span>
        </div>
      )}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  statsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
  },
  card: {
    padding: '10px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    backgroundColor: 'var(--bg-glass)',
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  cardLabel: {
    fontSize: '10px',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  cardVal: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--text-primary)',
    marginLeft: '2px',
  },
  moodSection: {
    padding: '12px 14px',
    backgroundColor: 'var(--bg-glass)',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  moodHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '4px',
  },
  moodTitle: {
    fontSize: '11px',
    fontWeight: '600',
    color: 'var(--text-primary)',
  },
  moodList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  moodItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  moodTextRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '11px',
  },
  moodLabel: {
    color: 'var(--text-primary)',
    fontWeight: '500',
  },
  moodPercent: {
    color: 'var(--text-secondary)',
  },
  progressBarBg: {
    width: '100%',
    height: '6px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 'var(--radius-full)',
    transition: 'width var(--transition-slow)',
  },
  moodEmpty: {
    padding: '12px 14px',
    backgroundColor: 'var(--bg-glass)',
    color: 'var(--text-muted)',
    fontSize: '11px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
  },
};
export default StatsPanel;
