import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { BackButton } from '../components/BackButton';
import { HomeButton } from '../components/HomeButton';
import type { UserProfile, LeaderboardEntry } from '../types';

/** LEADERBOARD AND POINTS. Points: Notify me = 10; each charge (log Spin activity) = 30. */
export default function UserImpact() {
  const navigate = useNavigate();
  const { username, logout } = useAuth();
  const userId = username ?? 'user-demo';
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [clearing, setClearing] = useState(false);

  const loadProfile = () => api.getUserProfile(userId).then(setProfile);
  const loadLeaderboard = () => api.getLeaderboard(15).then(setLeaderboard);

  useEffect(() => {
    loadProfile();
    loadLeaderboard();
  }, [userId]);

  const refresh = () => {
    setRefreshing(true);
    Promise.all([loadProfile(), loadLeaderboard()]).finally(() => setRefreshing(false));
  };

  const deleteAll = async () => {
    if (!window.confirm('Delete all leaderboard entries and all user accounts? Everyone will have to sign up again. This cannot be undone.')) return;
    setClearing(true);
    try {
      await api.clearLeaderboard();
      logout();
      navigate('/', { replace: true });
    } catch {
      loadLeaderboard();
    } finally {
      setClearing(false);
    }
  };

  const user = profile ?? {
    userId,
    username: username ?? 'Demo User',
    totalCleanEnergyPct: 0,
    greenPoints: 0,
    streakDays: 0,
    co2SavedKg: 0,
  };

  return (
    <main className="page impact-page">
      <div className="screen-top-actions">
        <HomeButton />
        <BackButton />
      </div>
      <div className="page-header">
        <h1>LEADERBOARD AND POINTS</h1>
        <p className="page-subtitle">Your points and clean charging leaderboard.</p>
      </div>

      <div className="card card-result">
        <h2 style={{ fontSize: '1.1rem', marginBottom: 10 }}>Your points</h2>
        <p><strong>{user.greenPoints}</strong> total points</p>
        <p style={{ fontSize: '0.9rem', color: 'var(--text2)', marginTop: 8 }}>
          Notify me = 10 pts · Each time you charge and save the environment (log Spin activity) = 30 pts
        </p>
        <p>You charged using <strong>{user.totalCleanEnergyPct.toFixed(0)}%</strong> clean energy</p>
        <p>Streak: <strong>{user.streakDays}</strong> days · CO₂ saved: <strong>{user.co2SavedKg.toFixed(2)} kg</strong></p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, margin: 0 }}>Leaderboard</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn-secondary" onClick={refresh} disabled={refreshing}>
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </button>
          <button type="button" className="btn-secondary" onClick={deleteAll} disabled={clearing} style={{ borderColor: 'var(--red, #c00)' }}>
            {clearing ? 'Clearing…' : 'Delete all'}
          </button>
        </div>
      </div>
      <div className="card leaderboard-card">
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid var(--surface2)' }}>
              <th style={{ padding: '8px 10px' }}>Rank</th>
              <th style={{ padding: '8px 10px' }}>Username</th>
              <th style={{ padding: '8px 10px' }}>Points</th>
              <th style={{ padding: '8px 10px' }}>Clean charging %</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.length === 0 && (
              <tr>
                <td colSpan={4} style={{ padding: '16px', textAlign: 'center', color: 'var(--text2)' }}>No entries yet. Charge and use Notify me to earn points.</td>
              </tr>
            )}
            {leaderboard.map((e) => (
              <tr key={e.rank} style={{ borderBottom: '1px solid var(--surface2)' }}>
                <td style={{ padding: '8px 10px' }}>{e.rank}</td>
                <td style={{ padding: '8px 10px' }}>{e.username}</td>
                <td style={{ padding: '8px 10px' }}>{e.greenPoints}</td>
                <td style={{ padding: '8px 10px' }}>{e.cleanChargingPct.toFixed(0)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
