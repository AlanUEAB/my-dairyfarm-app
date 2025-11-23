import React, { useContext } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useContext(AuthContext);
  const isLoginPage = location.pathname === '/login';
  const isManager = user?.role === 'manager';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Debug log of auth context to help troubleshoot rendering issues
  try {
    // eslint-disable-next-line no-console
    console.log('Header AuthContext:', { user });
  } catch (e) {
    // ignore
  }

  return (
    <header style={{
      backgroundColor: '#fff',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      padding: '1rem',
      position: 'sticky',
      top: 0,
      zIndex: 1000
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        {!isLoginPage && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2rem'
          }}>
            <Link 
              to={isManager ? "/admin" : "/dashboard"}
              style={{
                fontSize: '1.5rem',
                fontWeight: 'bold',
                color: '#2c3e50',
                textDecoration: 'none'
              }}
            >
              DairyFarm
            </Link>
            {user && (
              <nav style={{
                display: 'flex',
                gap: '1rem',
                alignItems: 'center'
              }}>
                {/* Dashboard link removed */}
              </nav>
            )}
          </div>
        )}
        
        {user && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <button
              onClick={handleLogout}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#e74c3c',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                transition: 'background-color 0.3s'
              }}
              onMouseOver={(e) => e.target.style.backgroundColor = '#c0392b'}
              onMouseOut={(e) => e.target.style.backgroundColor = '#e74c3c'}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}