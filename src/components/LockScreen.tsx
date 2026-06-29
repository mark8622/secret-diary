import React, { useState, useEffect } from 'react';
import { Shield, KeyRound, Check, LogOut, Lock } from 'lucide-react';
import { isPasswordSet, getPasswordInfo, setPasswordInfo } from '../services/settingsService';
import { hashPassword, generateSalt } from '../utils/passwordUtils';

interface LockScreenProps {
  onUnlock: () => void;
}

export const LockScreen: React.FC<LockScreenProps> = ({ onUnlock }) => {
  const [isRegistered, setIsRegistered] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkRegistration();
  }, []);

  const checkRegistration = async () => {
    try {
      const isSet = await isPasswordSet();
      setIsRegistered(isSet);
    } catch (err) {
      console.error(err);
      setError('설정 정보를 불러오는데 실패했습니다.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (password.length < 4) {
      setError('비밀번호는 최소 4글자 이상이어야 합니다.');
      return;
    }

    if (password !== confirmPassword) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }

    setLoading(true);
    try {
      const salt = generateSalt();
      const hash = await hashPassword(password, salt);
      await setPasswordInfo(hash, salt);
      onUnlock();
    } catch (err: any) {
      setError(`비밀번호 등록 중 오류가 발생했습니다: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const pwdInfo = await getPasswordInfo();
      if (!pwdInfo) {
        setError('저장된 비밀번호가 없습니다. 앱을 다시 시작해 주세요.');
        setLoading(false);
        return;
      }

      const inputHash = await hashPassword(password, pwdInfo.salt);
      if (inputHash === pwdInfo.hash) {
        onUnlock();
      } else {
        setError('비밀번호가 일치하지 않습니다.');
        setPassword('');
      }
    } catch (err: any) {
      setError(`인증 중 오류가 발생했습니다: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleExit = () => {
    if (window.api && typeof window.api.exitApp === 'function') {
      window.api.exitApp();
    } else {
      window.close();
    }
  };

  if (isRegistered === null) {
    return (
      <div style={styles.container}>
        <div className="glass-panel" style={styles.card}>
          <div style={styles.loadingSpinner}>로딩 중...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div className="glass-panel anim-slide-up" style={styles.card}>
        <div style={styles.header}>
          <div style={styles.iconContainer}>
            {isRegistered ? <Lock size={32} color="var(--accent-purple)" /> : <Shield size={32} color="var(--accent-cyan)" />}
          </div>
          <h1 style={styles.title}>로컬 AI 일기장</h1>
          <p style={styles.subtitle}>
            {isRegistered ? '개인 일기장을 보호하기 위해 비밀번호를 입력하세요' : '첫 사용을 위한 보안 비밀번호를 등록하세요'}
          </p>
        </div>

        {error && <div style={styles.errorAlert}>{error}</div>}

        {isRegistered ? (
          <form onSubmit={handleLogin} style={styles.form}>
            <div style={styles.inputWrapper}>
              <KeyRound size={18} style={styles.inputIcon} />
              <input
                type="password"
                placeholder="비밀번호 입력"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="input-text"
                style={styles.input}
                autoFocus
              />
            </div>
            <button type="submit" className="btn btn-primary" style={styles.submitBtn} disabled={loading}>
              {loading ? '인증 중...' : '일기장 열기'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} style={styles.form}>
            <div style={styles.inputWrapper}>
              <KeyRound size={18} style={styles.inputIcon} />
              <input
                type="password"
                placeholder="새 비밀번호 (4자 이상)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                className="input-text"
                style={styles.input}
                autoFocus
              />
            </div>
            <div style={styles.inputWrapper}>
              <Check size={18} style={styles.inputIcon} />
              <input
                type="password"
                placeholder="비밀번호 확인"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                className="input-text"
                style={styles.input}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={styles.submitBtn} disabled={loading}>
              {loading ? '등록 중...' : '비밀번호 등록'}
            </button>
          </form>
        )}

        <button 
          onClick={handleExit} 
          className="btn btn-secondary" 
          style={styles.exitBtn}
        >
          <LogOut size={16} />
          앱 종료
        </button>
      </div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100vw',
    height: '100vh',
    background: 'radial-gradient(circle at 50% 50%, #15182e 0%, #0a0b10 100%)',
    overflow: 'hidden',
  },
  card: {
    width: '420px',
    padding: '40px 32px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  loadingSpinner: {
    color: 'var(--text-secondary)',
    fontSize: '14px',
  },
  header: {
    marginBottom: '24px',
  },
  iconContainer: {
    width: '64px',
    height: '64px',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
    border: '1px solid var(--border-glass)',
    boxShadow: 'var(--shadow-sm)',
  },
  title: {
    fontFamily: 'Outfit, sans-serif',
    fontSize: '28px',
    fontWeight: '800',
    background: 'linear-gradient(135deg, #8b5cf6 0%, #06b6d4 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '14px',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
    padding: '0 16px',
  },
  form: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  inputWrapper: {
    position: 'relative',
    width: '100%',
  },
  inputIcon: {
    position: 'absolute',
    left: '12px',
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--text-muted)',
  },
  input: {
    paddingLeft: '38px',
    width: '100%',
  },
  submitBtn: {
    width: '100%',
    height: '44px',
    fontSize: '15px',
    marginTop: '6px',
  },
  exitBtn: {
    width: '100%',
    height: '40px',
    marginTop: '20px',
    border: '1px solid var(--border-glass)',
    color: 'var(--text-secondary)',
  },
  errorAlert: {
    width: '100%',
    padding: '10px 14px',
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    border: '1px solid rgba(244, 63, 94, 0.3)',
    borderRadius: 'var(--radius-md)',
    color: '#fda4af',
    fontSize: '13px',
    marginBottom: '16px',
    textAlign: 'left',
  },
};
export default LockScreen;
