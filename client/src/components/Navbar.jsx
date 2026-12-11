import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <NavLink to="/" className="brand">
        <img src="/favicon.svg" alt="" width="24" height="24" />
        ShelfShare
      </NavLink>
      {user && (
        <>
          <nav>
            <NavLink to="/" end>Dashboard</NavLink>
            <NavLink to="/items">Browse</NavLink>
            <NavLink to="/loans">My loans</NavLink>
            <NavLink to="/items/new">+ Add item</NavLink>
          </nav>
          <div className="nav-user">
            <span className="muted">{user.name}</span>
            <button className="btn btn-ghost" onClick={handleLogout}>Log out</button>
          </div>
        </>
      )}
    </header>
  );
}
