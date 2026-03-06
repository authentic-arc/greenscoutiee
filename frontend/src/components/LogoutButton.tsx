import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function LogoutButton() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  if (location.pathname === '/') return null;

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="logout-button"
      aria-label="Log out"
    >
      Logout
    </button>
  );
}
