import { Link } from 'react-router-dom';

export function HomeButton() {
  return (
    <Link to="/home" className="home-button" aria-label="Home">
      🏠 Home
    </Link>
  );
}
