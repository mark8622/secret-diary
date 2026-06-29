import React, { useState, useEffect } from 'react';
import { Calendar, Tag, Trash2, Save, Smile, Meh, Frown, Coffee, Flame, AlertCircle, Sparkles } from 'lucide-react';
import type { DiaryEntry } from '../types/diary';
import { saveEntry, deleteEntry } from '../services/diaryService';

interface DiaryEditorProps {
  activeEntry: DiaryEntry | null;
  selectedDate: string;
  onSave: (entry: DiaryEntry) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

const MOODS = [
  { name: '좋음', icon: Smile, color: 'var(--accent-emerald)', label: '좋음 😄' },
  { name: '보통', icon: Meh, color: 'var(--accent-cyan)', label: '보통 🙂' },
  { name: '나쁨', icon: Frown, color: 'var(--accent-rose)', label: '나쁨 😢' },
  { name: '피곤', icon: Coffee, color: 'var(--accent-purple)', label: '피곤 🥱' },
  { name: '화남', icon: Flame, color: 'var(--accent-rose)', label: '화남 😡' },
  { name: '불안', icon: AlertCircle, color: 'var(--accent-amber)', label: '불안 😰' }
];

export const DiaryEditor: React.FC<DiaryEditorProps> = ({
  activeEntry,
  selectedDate,
  onSave,
  onDelete,
  onNew
}) => {
  const [id, setId] = useState('');
  const [date, setDate] = useState(selectedDate);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [mood, setMood] = useState('보통');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Sync with activeEntry when it changes
  useEffect(() => {
    if (activeEntry) {
      setId(activeEntry.id);
      setDate(activeEntry.date);
      setTitle(activeEntry.title);
      setBody(activeEntry.body);
      setMood(activeEntry.mood || '보통');
      setError('');
      setSuccess('');
    } else {
      setId('');
      setDate(selectedDate);
      setTitle('');
      setBody('');
      setMood('보통');
      setError('');
      setSuccess('');
    }
  }, [activeEntry, selectedDate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!body.trim()) {
      setError('일기 본문을 작성해 주세요.');
      return;
    }

    try {
      const saved = await saveEntry({
        id: id || undefined,
        date,
        title,
        body,
        mood
      });
      setSuccess('일기가 안전하게 저장되었습니다.');
      onSave(saved);
      
      // Keep success message visible for 3 seconds
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (err: any) {
      setError(err.message || '저장 중 오류가 발생했습니다.');
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    if (window.confirm('이 일기를 정말 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) {
      try {
        await deleteEntry(id);
        onDelete(id);
      } catch (err: any) {
        setError(err.message || '삭제 중 오류가 발생했습니다.');
      }
    }
  };

  return (
    <div style={styles.editorContainer} className="anim-fade-in">
      <div style={styles.header}>
        <div style={styles.headerTitleGroup}>
          <h2 style={styles.panelTitle}>
            {id ? '일기 읽기 & 수정' : '새 일기 작성'}
          </h2>
          {activeEntry && (
            <span style={styles.timestamp}>
              작성: {new Date(activeEntry.createdAt).toLocaleString('ko-KR')}
              {activeEntry.updatedAt !== activeEntry.createdAt && 
                ` (수정: ${new Date(activeEntry.updatedAt).toLocaleString('ko-KR')})`}
            </span>
          )}
        </div>
        <button className="btn btn-secondary" onClick={onNew} style={styles.newBtn}>
          <Sparkles size={16} color="var(--accent-cyan)" />
          새 일기 쓰기
        </button>
      </div>

      {error && <div style={styles.errorAlert}>{error}</div>}
      {success && <div style={styles.successAlert}>{success}</div>}

      <form onSubmit={handleSave} style={styles.form}>
        <div style={styles.metaRow}>
          {/* Date Picker */}
          <div style={styles.metaItem}>
            <Calendar size={16} color="var(--text-muted)" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={styles.dateInput}
              className="input-text"
              required
            />
          </div>

          {/* Mood Selector */}
          <div style={styles.moodContainer}>
            <span style={styles.metaLabel}>오늘의 감정:</span>
            <div style={styles.moodGrid}>
              {MOODS.map((m) => {
                const MoodIcon = m.icon;
                const isSelected = mood === m.name;
                return (
                  <button
                    key={m.name}
                    type="button"
                    title={m.name}
                    onClick={() => setMood(m.name)}
                    style={{
                      ...styles.moodBtn,
                      backgroundColor: isSelected ? m.color : 'var(--bg-tertiary)',
                      color: isSelected ? '#ffffff' : 'var(--text-secondary)',
                      borderColor: isSelected ? m.color : 'var(--border-glass)'
                    }}
                  >
                    <MoodIcon size={16} />
                    <span style={styles.moodBtnLabel}>{m.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Title Input */}
        <input
          type="text"
          placeholder="제목 입력 (비워두면 본문 첫 줄로 설정됩니다)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={styles.titleInput}
          className="input-text"
        />

        {/* Body Text Area */}
        <div style={styles.bodyWrapper}>
          <textarea
            placeholder="오늘 하루 있었던 일들을 차분하게 일기로 기록해 보세요..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            style={styles.bodyTextarea}
            required
          />
        </div>

        {/* Auto extracted keywords display (Read only) */}
        {activeEntry && activeEntry.keywords && activeEntry.keywords.length > 0 && (
          <div style={styles.keywordsRow}>
            <Tag size={14} color="var(--text-muted)" />
            <span style={styles.keywordLabel}>AI 분석 키워드:</span>
            <div style={styles.keywordsList}>
              {activeEntry.keywords.map((kw, idx) => (
                <span key={idx} style={styles.keywordTag}>
                  #{kw}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div style={styles.actionRow}>
          {id && (
            <button
              type="button"
              onClick={handleDelete}
              className="btn btn-danger"
              style={styles.deleteBtn}
            >
              <Trash2 size={16} />
              삭제하기
            </button>
          )}
          
          <button type="submit" className="btn btn-primary" style={styles.saveBtn}>
            <Save size={16} />
            일기 저장
          </button>
        </div>
      </form>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  editorContainer: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    padding: '24px',
    backgroundColor: 'var(--bg-primary)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '16px',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '12px',
  },
  headerTitleGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  panelTitle: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '20px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  timestamp: {
    fontSize: '11px',
    color: 'var(--text-muted)',
  },
  newBtn: {
    padding: '6px 12px',
    fontSize: '13px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    gap: '16px',
    overflow: 'hidden',
  },
  metaRow: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '24px',
  },
  metaItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  dateInput: {
    padding: '6px 10px',
    fontSize: '13px',
    width: '150px',
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-md)',
  },
  moodContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  metaLabel: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    fontWeight: '500',
  },
  moodGrid: {
    display: 'flex',
    gap: '6px',
  },
  moodBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 10px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid transparent',
    fontSize: '12px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all var(--transition-fast)',
  },
  moodBtnLabel: {
    fontSize: '11px',
  },
  titleInput: {
    fontSize: '16px',
    fontWeight: '600',
    padding: '12px 16px',
  },
  bodyWrapper: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minHeight: '150px',
  },
  bodyTextarea: {
    flex: 1,
    padding: '16px',
    backgroundColor: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-md)',
    fontFamily: 'inherit',
    fontSize: '14px',
    lineHeight: '1.6',
    resize: 'none',
    outline: 'none',
    transition: 'border-color var(--transition-fast)',
  },
  keywordsRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 12px',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-md)',
  },
  keywordLabel: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
  },
  keywordsList: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
  },
  keywordTag: {
    fontSize: '12px',
    fontWeight: '500',
    color: 'var(--accent-cyan)',
  },
  actionRow: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    marginTop: 'auto',
    borderTop: '1px solid var(--border-glass)',
    paddingTop: '12px',
  },
  deleteBtn: {
    marginRight: 'auto',
  },
  saveBtn: {
    width: '120px',
  },
  errorAlert: {
    padding: '8px 12px',
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    border: '1px solid rgba(244, 63, 94, 0.25)',
    color: '#fda4af',
    borderRadius: 'var(--radius-md)',
    fontSize: '13px',
  },
  successAlert: {
    padding: '8px 12px',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    border: '1px solid rgba(16, 185, 129, 0.25)',
    color: '#a7f3d0',
    borderRadius: 'var(--radius-md)',
    fontSize: '13px',
  },
};
export default DiaryEditor;
