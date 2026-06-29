import React, { useState } from 'react';
import { Settings, X, Eye, EyeOff, Save, Download, Upload, Trash2, Database, Key } from 'lucide-react';
import { setGeminiApiKey, resetDatabase } from '../services/settingsService';
import { exportBackup, importBackup } from '../services/backupService';

interface SettingsPanelProps {
  apiKey: string;
  onSaveKey: (key: string) => void;
  onBackupRestoreComplete: () => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  apiKey,
  onSaveKey,
  onBackupRestoreComplete,
  onClose
}) => {
  const [keyInput, setKeyInput] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    try {
      await setGeminiApiKey(keyInput.trim());
      onSaveKey(keyInput.trim());
      setSuccess('Gemini API 키가 성공적으로 저장되었습니다.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(`저장 실패: ${err.message}`);
    }
  };

  const handleExport = async () => {
    setError('');
    setSuccess('');
    try {
      await exportBackup();
      setSuccess('백업 파일 내보내기가 완료되었습니다.');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(`백업 실패: ${err.message}`);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    setSuccess('');
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value to allow selecting same file again if desired
    const target = e.target;
    
    const confirmMsg = importMode === 'replace'
      ? '주의: 기존의 모든 일기와 설정 데이터가 삭제되고 백업 데이터로 대체됩니다. 진행하시겠습니까?'
      : '가져온 일기 데이터를 기존 목록에 병합합니다. 진행하시겠습니까?';
      
    if (!window.confirm(confirmMsg)) {
      target.value = '';
      return;
    }

    setLoading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const jsonText = event.target?.result as string;
        const result = await importBackup(jsonText, importMode);
        setSuccess(`성공적으로 일기 데이터 복원이 완료되었습니다. (복원된 개수: ${result.count}개)`);
        onBackupRestoreComplete();
        setTimeout(() => setSuccess(''), 4000);
      } catch (err: any) {
        setError(`가져오기 실패: ${err.message}`);
      } finally {
        setLoading(false);
        target.value = '';
      }
    };
    reader.onerror = () => {
      setError('파일을 읽는 중에 실패했습니다.');
      setLoading(false);
      target.value = '';
    };
    reader.readAsText(file);
  };

  const handleReset = async () => {
    setError('');
    setSuccess('');
    
    const doubleConfirm = window.confirm(
      '정말로 데이터베이스를 초기화하시겠습니까?\n이 작업을 실행하면 모든 일기 데이터와 설정이 영구적으로 제거되며, 이 작업은 되돌릴 수 없습니다.'
    );

    if (doubleConfirm) {
      const typeConfirm = window.prompt(
        '영구 삭제를 확인하려면 입력창에 "삭제" 라고 정확히 입력해 주세요.'
      );

      if (typeConfirm === '삭제') {
        setLoading(true);
        try {
          await resetDatabase();
          setSuccess('데이터베이스가 완전히 초기화되었습니다. 잠시 후 새로고침합니다.');
          onBackupRestoreComplete();
          setTimeout(() => {
            window.location.reload();
          }, 2000);
        } catch (err: any) {
          setError(`초기화 오류: ${err.message}`);
        } finally {
          setLoading(false);
        }
      } else {
        setError('취소되었습니다. 입력한 내용이 "삭제" 와 다릅니다.');
      }
    }
  };

  return (
    <div style={styles.overlay} className="anim-fade-in">
      <div className="glass-panel anim-slide-up" style={styles.container}>
        <div style={styles.header}>
          <div style={styles.headerTitle}>
            <Settings size={20} color="var(--accent-purple)" />
            <h3 style={styles.titleText}>설정 & 백업 관리</h3>
          </div>
          <button onClick={onClose} style={styles.closeBtn} className="btn-icon" title="닫기">
            <X size={16} />
          </button>
        </div>

        {error && <div style={styles.errorAlert}>{error}</div>}
        {success && <div style={styles.successAlert}>{success}</div>}

        <div style={styles.contentBody}>
          
          {/* Gemini API Section */}
          <div style={styles.section} className="glass-panel">
            <div style={styles.sectionHeader}>
              <Key size={16} color="var(--accent-cyan)" />
              <span style={styles.sectionTitle}>Gemini API Key 설정</span>
            </div>
            
            <form onSubmit={handleSaveKey} style={styles.apiKeyForm}>
              <p style={styles.helpText}>
                기간별 요약과 자연어 질문 분석 기능을 사용하려면 Google Gemini API 키가 필요합니다. 
                API 키는 사용자의 로컬 브라우저 보안 저장소에만 안전하게 저장되며, 분석 실행 시에만 일기 데이터가 Google API로 전송됩니다.
              </p>
              
              <div style={styles.inputWrapper}>
                <input
                  type={showKey ? 'text' : 'password'}
                  placeholder="AI API Key 입력 (AI_Key_...)"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  style={styles.keyInput}
                  className="input-text"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  style={styles.showHideBtn}
                  title={showKey ? '숨기기' : '보이기'}
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <button type="submit" className="btn btn-primary" style={styles.saveBtn}>
                <Save size={14} />
                API Key 저장
              </button>
            </form>
          </div>

          {/* Backup & Restore Section */}
          <div style={styles.section} className="glass-panel">
            <div style={styles.sectionHeader}>
              <Database size={16} color="var(--accent-purple)" />
              <span style={styles.sectionTitle}>데이터 백업 및 복원</span>
            </div>
            
            <div style={styles.backupGrid}>
              <div style={styles.backupCol}>
                <h5 style={styles.subTitle}>내보내기 (Backup)</h5>
                <p style={styles.helpText}>일기와 암호화 설정 정보를 JSON 파일 형식으로 로컬에 내보냅니다.</p>
                <button onClick={handleExport} className="btn btn-secondary" style={styles.actionBtn}>
                  <Download size={14} />
                  백업 파일 다운로드
                </button>
              </div>

              <div style={{ ...styles.backupCol, borderLeft: '1px solid var(--border-glass)', paddingLeft: '20px' }}>
                <h5 style={styles.subTitle}>가져오기 (Restore)</h5>
                <p style={styles.helpText}>저장해둔 JSON 백업 파일로부터 일기를 복원합니다.</p>
                
                <div style={styles.importModeSelector}>
                  <label style={styles.radioLabel}>
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                    />
                    기존 데이터와 병합
                  </label>
                  <label style={{ ...styles.radioLabel, marginLeft: '12px' }}>
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    기존 데이터 삭제 후 덮어쓰기
                  </label>
                </div>

                <div style={styles.fileInputWrapper}>
                  <button className="btn btn-primary" style={styles.actionBtn} disabled={loading}>
                    <Upload size={14} />
                    백업 파일 선택
                  </button>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    style={styles.fileInputHidden}
                    disabled={loading}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Danger zone Section */}
          <div style={{ ...styles.section, borderColor: 'rgba(244,63,94,0.2)' }} className="glass-panel">
            <div style={styles.sectionHeader}>
              <Trash2 size={16} color="var(--accent-rose)" />
              <span style={{ ...styles.sectionTitle, color: 'var(--accent-rose)' }}>위험 구역 (Danger Zone)</span>
            </div>
            
            <div style={styles.dangerRow}>
              <div>
                <h5 style={{ ...styles.subTitle, color: 'var(--accent-rose)' }}>모든 데이터 영구 삭제</h5>
                <p style={styles.helpText}>일기 데이터베이스를 비우고 비밀번호 및 키 설정을 초기화합니다. 백업이 없으면 복구할 수 없습니다.</p>
              </div>
              
              <button onClick={handleReset} className="btn btn-danger" style={styles.resetBtn} disabled={loading}>
                <Trash2 size={14} />
                DB 초기화
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(5, 5, 8, 0.75)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  container: {
    width: '680px',
    maxWidth: '90%',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    padding: '24px',
    backgroundColor: 'var(--bg-secondary)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '12px',
  },
  headerTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  titleText: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '18px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  closeBtn: {
    width: '28px',
    height: '28px',
  },
  contentBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    overflowY: 'auto',
    flex: 1,
    paddingRight: '4px',
  },
  section: {
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    backgroundColor: 'var(--bg-primary)',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    borderBottom: '1px solid var(--border-glass)',
    paddingBottom: '6px',
  },
  sectionTitle: {
    fontSize: '13px',
    fontWeight: '700',
    color: 'var(--text-primary)',
  },
  apiKeyForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  helpText: {
    fontSize: '12px',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
  },
  keyInput: {
    paddingRight: '40px',
    height: '38px',
  },
  showHideBtn: {
    position: 'absolute',
    right: '10px',
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    alignSelf: 'flex-end',
    padding: '6px 16px',
    fontSize: '12px',
  },
  subTitle: {
    fontSize: '13px',
    fontWeight: '600',
    color: 'var(--text-primary)',
    marginBottom: '4px',
  },
  backupGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px',
    marginTop: '4px',
  },
  backupCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  importModeSelector: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    fontSize: '11px',
    color: 'var(--text-secondary)',
    margin: '4px 0',
  },
  radioLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
  },
  fileInputWrapper: {
    position: 'relative',
    display: 'inline-block',
    overflow: 'hidden',
  },
  fileInputHidden: {
    position: 'absolute',
    left: 0,
    top: 0,
    opacity: 0,
    cursor: 'pointer',
    width: '100%',
    height: '100%',
  },
  actionBtn: {
    width: '100%',
    height: '34px',
    fontSize: '12px',
  },
  dangerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '24px',
  },
  resetBtn: {
    height: '36px',
    fontSize: '12px',
    minWidth: '100px',
  },
  errorAlert: {
    padding: '8px 12px',
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    border: '1px solid rgba(244, 63, 94, 0.25)',
    color: '#fda4af',
    borderRadius: 'var(--radius-md)',
    fontSize: '12px',
    marginBottom: '10px',
  },
  successAlert: {
    padding: '8px 12px',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    border: '1px solid rgba(16, 185, 129, 0.25)',
    color: '#a7f3d0',
    borderRadius: 'var(--radius-md)',
    fontSize: '12px',
    marginBottom: '10px',
  },
};
export default SettingsPanel;
