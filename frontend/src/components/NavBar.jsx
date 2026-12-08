import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? '/my-parcels' : '/login'} className="navbar-brand">
          <span className="brand-dot" />
          SwiftParcel
        </Link>

        <nav className="navbar-links">
          {token ? (
            <>
              <Link to="/book" className="nav-link">
                Book Parcel
              </Link>
              <Link to="/my-parcels" className="nav-link">
                My Parcels
              </Link>
              {role === 'agent' && (
                <Link to="/agent" className="nav-link nav-link-agent">
                  Agent Panel
                </Link>
              )}
              <div className="nav-user">
                <span className="user-pill">
                  {customer?.name} ({role})
                </span>
                <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
                  Logout
                </button>
              </div>
            </>
          ) : (
            <Link to="/login" className="nav-link">
              Login / Register
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
