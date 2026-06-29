import React, { useState } from 'react';
import { Brain, Calendar, Send, Copy, Trash2, ShieldAlert, Sparkles, Loader2 } from 'lucide-react';
import type { DiaryEntry } from '../types/diary';
import { getEntriesByDateRange } from '../services/diaryService';
import { summarizeDiaries, askGemini } from '../services/geminiService';
import { getTodayDateString } from '../utils/dateUtils';

interface AiPanelProps {
  apiKey?: string;
}

export const AiPanel: React.FC<AiPanelProps> = ({ apiKey }) => {
  const today = getTodayDateString();
  
  // Default range: past 7 days
  const defaultStartDate = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const date = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${date}`;
  })();

  const [startDate, setStartDate] = useState(defaultStartDate);
  const [endDate, setEndDate] = useState(today);
  const [question, setQuestion] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [modalAction, setModalAction] = useState<'summarize' | 'ask' | null>(null);
  const [targetEntries, setTargetEntries] = useState<DiaryEntry[]>([]);

  const validateInputsAndFetch = async (): Promise<DiaryEntry[] | null> => {
    setError('');
    setSuccess('');

    if (!apiKey) {
      setError('Gemini API 키가 등록되지 않았습니다. 우측 상단 설정 기어 아이콘을 클릭하여 API 키를 저장해 주세요.');
      return null;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) {
      setError('시작일은 종료일보다 이전 날짜여야 합니다.');
      return null;
    }

    const entries = await getEntriesByDateRange(startDate, endDate);
    if (entries.length === 0) {
      setError('해당 기간에 작성된 일기가 없습니다. 먼저 일기를 작성해 주세요.');
      return null;
    }

    return entries;
  };

  const handleSummarize = async () => {
    const entries = await validateInputsAndFetch();
    if (!entries) return;
    setTargetEntries(entries);
    setModalAction('summarize');
    setShowConfirmModal(true);
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    const entries = await validateInputsAndFetch();
    if (!entries) return;
    setTargetEntries(entries);
    setModalAction('ask');
    setShowConfirmModal(true);
  };

  const handleConfirmAction = async () => {
    setShowConfirmModal(false);
    setLoading(true);
    setError('');

    try {
      if (modalAction === 'summarize') {
        const summary = await summarizeDiaries(targetEntries, apiKey!);
        setOutput(summary);
        setSuccess('AI 요약 완료!');
        setTimeout(() => setSuccess(''), 3000);
      } else if (modalAction === 'ask') {
        const answer = await askGemini(targetEntries, question, apiKey!);
        setOutput(answer);
        setQuestion('');
        setSuccess('질문 답변 완료!');
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err: any) {
      setError(err.message || '분석 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
      setModalAction(null);
    }
  };

  const handleCopy = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setSuccess('클립보드에 복사되었습니다.');
    setTimeout(() => setSuccess(''), 2000);
  };

  const handleClear = () => {
    setOutput('');
    setError('');
  };

  // Custom text renderer for beautiful structured markdown preview
  const parseMarkdownToJsx = (text: string) => {
    if (!text) return null;

    return text.split('\n').map((line, idx) => {
      // 1. Headings (###, ##, #)
      if (line.startsWith('### ')) {
        return <h5 key={idx} style={styles.mdH3}>{line.slice(4)}</h5>;
      }
      if (line.startsWith('## ')) {
        return <h4 key={idx} style={styles.mdH2}>{line.slice(3)}</h4>;
      }
      if (line.startsWith('# ')) {
        return <h3 key={idx} style={styles.mdH1}>{line.slice(2)}</h3>;
      }

      // 2. Unordered lists (* or -)
      if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
        const content = line.trim().slice(2);
        return <li key={idx} style={styles.mdLi}>{formatBoldText(content)}</li>;
      }

      // 3. Numbered lists (e.g. 1. )
      const matchNum = line.trim().match(/^(\d+)\.\s(.*)/);
      if (matchNum) {
        return (
          <div key={idx} style={styles.mdNumItem}>
            <span style={styles.mdNumPrefix}>{matchNum[1]}.</span>
            <span style={styles.mdNumContent}>{formatBoldText(matchNum[2])}</span>
          </div>
        );
      }

      // 4. Fallback line paragraph
      if (!line.trim()) {
        return <div key={idx} style={{ height: '8px' }} />;
      }
      return <p key={idx} style={styles.mdP}>{formatBoldText(line)}</p>;
    });
  };

  // Regex to style **bold** markdown tags in text
  const formatBoldText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} style={styles.boldText}>{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div style={styles.container}>
      <div style={styles.controlRow}>
        {/* Left side: API status & dates picker */}
        <div style={styles.leftControls}>
          <div style={styles.panelHeader}>
            <Brain size={20} color="var(--accent-cyan)" />
            <h4 style={styles.panelTitle}>AI 일기 요약 & 질문</h4>
          </div>
          
          <div style={styles.rangePicker}>
            <Calendar size={14} color="var(--text-muted)" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={styles.dateInput}
            />
            <span style={{ color: 'var(--text-muted)' }}>~</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={styles.dateInput}
            />
            <button
              onClick={handleSummarize}
              disabled={loading || !apiKey}
              className="btn btn-primary"
              style={styles.btnAction}
            >
              <Sparkles size={14} />
              이 기간 요약
            </button>
          </div>
        </div>

        {/* Right side: custom question form */}
        <form onSubmit={handleAsk} style={styles.rightForm}>
          <input
            type="text"
            placeholder="이 기간의 일기에 대해 질문해 보세요 (예: 이 때 내 고민이 뭐였어?)"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={loading || !apiKey}
            style={styles.questionInput}
            className="input-text"
          />
          <button
            type="submit"
            disabled={loading || !apiKey || !question.trim()}
            className="btn btn-secondary"
            style={styles.btnAction}
          >
            <Send size={14} />
            질문하기
          </button>
        </form>
      </div>

      {/* Main output response zone */}
      <div style={styles.outputWorkspace} className="glass-panel">
        {loading && (
          <div style={styles.loadingOverlay}>
            <Loader2 size={32} style={styles.spinner} />
            <span style={styles.loadingText}>AI 비서가 일기 더미를 정독하고 분석하는 중입니다...</span>
          </div>
        )}

        {!apiKey && (
          <div style={styles.keyWarning}>
            <ShieldAlert size={28} color="var(--accent-rose)" />
            <div style={styles.warningMessage}>
              <strong>Gemini API 키가 아직 설정되지 않았습니다.</strong>
              <p>우측 상단의 설정 아이콘을 누르고 API 키를 입력해 주세요. 일기 정보는 로컬에만 보관됩니다.</p>
            </div>
          </div>
        )}

        {apiKey && !output && !loading && (
          <div style={styles.emptyOutput}>
            <Brain size={42} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '8px' }} />
            <p>기간을 선택하고 <strong>‘이 기간 요약’</strong>을 누르거나 <strong>자연어 질문</strong>을 입력해 분석을 진행해 보세요.</p>
            <span>* 분석 실행 시에만 선택한 날짜들의 일기가 Gemini API로 전송됩니다.</span>
          </div>
        )}

        {output && !loading && (
          <div style={styles.outputScroll}>
            {parseMarkdownToJsx(output)}
          </div>
        )}

        {/* Floating actions for output content */}
        {output && !loading && (
          <div style={styles.floatingActions}>
            <button onClick={handleCopy} className="btn btn-secondary" style={styles.floatBtn} title="결과 복사">
              <Copy size={14} />
              복사
            </button>
            <button onClick={handleClear} className="btn btn-secondary" style={styles.floatBtn} title="지우기">
              <Trash2 size={14} />
              지우기
            </button>
          </div>
        )}

        {/* Temporary toasts */}
        {error && <div style={{ ...styles.toast, backgroundColor: 'rgba(244,63,94,0.9)' }}>{error}</div>}
        {success && <div style={{ ...styles.toast, backgroundColor: 'rgba(16,185,129,0.9)' }}>{success}</div>}
      </div>

      {/* Privacy Confirmation Glassmorphism Modal */}
      {showConfirmModal && (
        <div style={styles.modalOverlay}>
          <div className="glass-panel anim-slide-up" style={styles.modalContent}>
            <div style={styles.modalHeader}>
              <ShieldAlert size={22} color="var(--accent-rose)" />
              <h4 style={styles.modalTitle}>AI 전송 및 사생활 보호 안내</h4>
            </div>
            
            <div style={styles.modalBody}>
              <p style={styles.modalText}>
                선택한 기간 동안 작성된 일기 <strong>{targetEntries.length}개</strong>의 내용이
                분석을 위해 <strong>Google Gemini API</strong> 서버로 전송됩니다.
              </p>
              <div style={styles.modalWarningBox}>
                <p style={{ margin: 0 }}>
                  * 일기 내용은 인공지능 요약/분석 완료 즉시 휘발되며, 외부 서버에 영구 보관되지 않습니다.
                </p>
              </div>
            </div>

            <div style={styles.modalActions}>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmModal(false);
                  setModalAction(null);
                }}
                className="btn btn-secondary"
                style={styles.modalBtn}
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className="btn btn-primary"
                id="btn-confirm-send"
                style={{ ...styles.modalBtn, backgroundColor: 'var(--accent-rose)', border: 'none' }}
              >
                전송 및 분석 시작
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    padding: '12px 18px',
    gap: '10px',
  },
  controlRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '20px',
  },
  leftControls: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  panelHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  panelTitle: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '13px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  rangePicker: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  dateInput: {
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border-glass)',
    borderRadius: 'var(--radius-md)',
    padding: '4px 8px',
    fontSize: '12px',
    outline: 'none',
    width: '120px',
  },
  rightForm: {
    display: 'flex',
    flex: 1,
    alignItems: 'center',
    gap: '8px',
    marginTop: '18px',
  },
  questionInput: {
    flex: 1,
    height: '32px',
    fontSize: '12px',
    padding: '6px 12px',
  },
  btnAction: {
    height: '32px',
    padding: '0 12px',
    fontSize: '12px',
  },
  outputWorkspace: {
    flex: 1,
    position: 'relative',
    backgroundColor: 'var(--bg-primary)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
    display: 'flex',
  },
  outputScroll: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 20px',
    fontSize: '13px',
    lineHeight: '1.6',
    color: 'var(--text-primary)',
  },
  loadingOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(10, 11, 16, 0.85)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    zIndex: 2,
  },
  spinner: {
    color: 'var(--accent-purple)',
    animation: 'spin 1.5s linear infinite',
  },
  loadingText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
  },
  keyWarning: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: '24px',
    gap: '12px',
    color: 'var(--text-secondary)',
    textAlign: 'left',
  },
  warningMessage: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    fontSize: '12px',
  },
  emptyOutput: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: '20px',
    color: 'var(--text-secondary)',
    fontSize: '12px',
    textAlign: 'center',
  },
  floatingActions: {
    position: 'absolute',
    right: '12px',
    bottom: '12px',
    display: 'flex',
    gap: '8px',
    zIndex: 1,
  },
  floatBtn: {
    padding: '4px 8px',
    height: '26px',
    fontSize: '11px',
    backgroundColor: 'rgba(27, 30, 48, 0.8)',
    backdropFilter: 'blur(4px)',
  },
  toast: {
    position: 'absolute',
    top: '12px',
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '6px 16px',
    borderRadius: 'var(--radius-full)',
    color: '#ffffff',
    fontSize: '11px',
    fontWeight: '600',
    boxShadow: 'var(--shadow-md)',
    zIndex: 10,
    animation: 'fadeIn 0.2s ease',
  },
  // Markdown rendering specific sub-styles
  mdH1: {
    fontSize: '16px',
    fontWeight: '700',
    margin: '12px 0 6px 0',
    color: 'var(--text-primary)',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '2px',
  },
  mdH2: {
    fontSize: '14px',
    fontWeight: '700',
    margin: '10px 0 6px 0',
    color: 'var(--accent-cyan)',
  },
  mdH3: {
    fontSize: '13px',
    fontWeight: '600',
    margin: '8px 0 4px 0',
    color: 'var(--accent-purple)',
  },
  mdP: {
    marginBottom: '8px',
    fontSize: '13px',
    lineHeight: '1.6',
    color: 'var(--text-secondary)',
  },
  mdLi: {
    marginLeft: '20px',
    marginBottom: '4px',
    listStyleType: 'disc',
    color: 'var(--text-secondary)',
  },
  mdNumItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '6px',
    marginBottom: '6px',
  },
  mdNumPrefix: {
    fontWeight: '700',
    color: 'var(--accent-purple)',
    minWidth: '18px',
  },
  mdNumContent: {
    color: 'var(--text-secondary)',
  },
  boldText: {
    color: 'var(--text-primary)',
    fontWeight: '600',
  },
  modalOverlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(5, 5, 8, 0.8)',
    backdropFilter: 'blur(6px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalContent: {
    width: '440px',
    padding: '24px',
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border-glass)',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    boxShadow: 'var(--shadow-lg)',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '10px',
  },
  modalTitle: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '15px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  modalBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  modalText: {
    fontSize: '13px',
    color: 'var(--text-secondary)',
    lineHeight: '1.6',
    textAlign: 'left',
  },
  modalWarningBox: {
    padding: '10px 12px',
    backgroundColor: 'rgba(244, 63, 94, 0.1)',
    border: '1px solid rgba(244, 63, 94, 0.25)',
    borderRadius: 'var(--radius-md)',
    color: '#fda4af',
    fontSize: '11px',
    lineHeight: '1.5',
    textAlign: 'left',
  },
  modalActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    borderTop: '1px solid var(--border-glass)',
    paddingTop: '12px',
    marginTop: '6px',
  },
  modalBtn: {
    padding: '6px 14px',
    height: '34px',
    fontSize: '12px',
  },
};

// Add standard spinner animation to document style
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.innerHTML = `
    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
}
export default AiPanel;
