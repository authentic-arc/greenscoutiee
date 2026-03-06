import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

type Mode = 'login' | 'signup';

export default function Login() {
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, signup, isLoggedIn } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoggedIn) navigate('/home', { replace: true });
  }, [isLoggedIn, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const result = await signup(username, password, confirmPassword);
        if (result.ok) {
          navigate('/home', { replace: true });
        } else {
          setError(result.error ?? 'Sign up failed');
        }
      } else {
        const result = await login(username, password);
        if (result.ok) {
          navigate('/home', { replace: true });
        } else {
          setError(result.error ?? 'Log in failed');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode((m) => (m === 'login' ? 'signup' : 'login'));
    setError('');
    setConfirmPassword('');
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-header">
          <h1>GreenCharge Scout</h1>
          <p>{mode === 'signup' ? 'Create an account' : 'Sign in to find the greenest charging on campus.'}</p>
        </div>
        <form onSubmit={handleSubmit} className="login-form">
          <input
            type="text"
            placeholder="Email or username (e.g. you@ucsd.edu)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input login-input"
            autoComplete="username email"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input login-input"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            required
          />
          {mode === 'signup' && (
            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input login-input"
              autoComplete="new-password"
              required
            />
          )}
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? '…' : mode === 'signup' ? 'Sign up' : 'Log in'}
          </button>
          <button type="button" className="btn-secondary login-switch" onClick={switchMode}>
            {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Log in'}
          </button>
        </form>
        {error && (
          <div className="login-error">
            <p>{error}</p>
            <button type="button" className="btn-secondary" onClick={() => { setError(''); setPassword(''); setConfirmPassword(''); }}>
              Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
