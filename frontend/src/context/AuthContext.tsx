import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

const STORAGE_KEY = 'greencharge_username';

type AuthContextType = {
  username: string | null;
  isLoggedIn: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signup: (username: string, password: string, confirmPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (username) sessionStorage.setItem(STORAGE_KEY, username);
    else sessionStorage.removeItem(STORAGE_KEY);
  }, [username]);

  const login = async (user: string, password: string) => {
    const { api } = await import('../api');
    const res = await api.login(user.trim(), password);
    if (res.success && res.username) {
      setUsername(res.username);
      return { ok: true };
    }
    return { ok: false, error: res.error || 'Invalid username or password' };
  };

  const signup = async (user: string, password: string, confirmPassword: string) => {
    if (password !== confirmPassword) {
      return { ok: false, error: 'Passwords do not match' };
    }
    if (!password || password.length < 1) {
      return { ok: false, error: 'Choose a password' };
    }
    const { api } = await import('../api');
    const res = await api.signup(user.trim(), password);
    if (res.success && res.username) {
      setUsername(res.username);
      return { ok: true };
    }
    return { ok: false, error: res.error || 'Sign up failed' };
  };

  const logout = () => setUsername(null);

  return (
    <AuthContext.Provider
      value={{
        username,
        isLoggedIn: !!username,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
