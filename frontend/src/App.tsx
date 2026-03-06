import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { LogoutButton } from './components/LogoutButton';
import Login from './screens/Login';
import Home from './screens/Home';
import MapDashboard from './screens/MapDashboard';
import Optimizer from './screens/Optimizer';
import SmartOutlet from './screens/SmartOutlet';
import FleetPlanner from './screens/FleetPlanner';
import UserImpact from './screens/UserImpact';
import './App.css';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isLoggedIn } = useAuth();
  if (!isLoggedIn) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function Nav() {
  const location = useLocation();
  const hideNav = location.pathname === '/' || location.pathname === '/home';
  if (hideNav) return null;
  return (
    <nav className="nav-bottom">
      <NavLink to="/home" className={({ isActive }) => (isActive ? 'active' : '')}>
        <span aria-hidden>🏠</span> Home
      </NavLink>
      <NavLink to="/map" className={({ isActive }) => (isActive ? 'active' : '')}>
        <span aria-hidden>🗺️</span> Map
      </NavLink>
      <NavLink to="/optimizer" className={({ isActive }) => (isActive ? 'active' : '')}>
        <span aria-hidden>🔋</span> Charge
      </NavLink>
      <NavLink to="/outlet" className={({ isActive }) => (isActive ? 'active' : '')}>
        <span aria-hidden>🔌</span> Outlet
      </NavLink>
      <NavLink to="/fleet" className={({ isActive }) => (isActive ? 'active' : '')}>
        <span aria-hidden>🏢</span> Fleet
      </NavLink>
      <NavLink to="/impact" className={({ isActive }) => (isActive ? 'active' : '')}>
        <span aria-hidden>🌱</span> Impact
      </NavLink>
    </nav>
  );
}

function App() {
  const [backendUp, setBackendUp] = useState<boolean | null>(null);
  useEffect(() => {
    fetch(`${API_BASE}/locations`).then((r) => setBackendUp(r.ok)).catch(() => setBackendUp(false));
  }, []);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <div className="corner-logout">
          <LogoutButton />
        </div>
        {backendUp === false && (
          <div className="demo-banner">
            📡 Demo data. Start backend for live Scout data.
          </div>
        )}
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
          <Route path="/map" element={<ProtectedRoute><MapDashboard /></ProtectedRoute>} />
          <Route path="/optimizer" element={<ProtectedRoute><Optimizer /></ProtectedRoute>} />
          <Route path="/outlet" element={<ProtectedRoute><SmartOutlet /></ProtectedRoute>} />
          <Route path="/fleet" element={<ProtectedRoute><FleetPlanner /></ProtectedRoute>} />
          <Route path="/impact" element={<ProtectedRoute><UserImpact /></ProtectedRoute>} />
        </Routes>
        <Nav />
      </div>
    </BrowserRouter>
  );
}

export default App;
