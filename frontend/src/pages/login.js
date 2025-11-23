import React, { useState, useContext } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

export default function Login() {
  // Minimal public login (no seeded credentials)
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!username || !password) {
      setError('Username and password are required');
      return;
    }

    try {
      const res = await api.post('/auth/login', { username, password });

      // Keep existing validation (api wrapper may return different shapes)
      if (!res || !res.success || !res.data) {
        throw new Error('Invalid response from server');
      }

      const { token, user } = res.data;
      if (!token || !user || !user.role) {
        throw new Error('Missing authentication data');
      }

      sessionStorage.clear();
      // Ensure shopName is always present for shopkeeper
      if (user.role === 'shopkeeper' && !user.shopName) {
        user.shopName = '';
      }
      sessionStorage.setItem('user', JSON.stringify(user));
      auth.login(token, user);

      const destination = user?.role === 'manager' ? '/admin' : '/dashboard';
      navigate(destination, { replace: true });
    } catch (err) {
      const msg = err?.body?.message || err?.message || 'Login failed. Please try again.';
      setError(msg);
    }
  };

  return (
    <div className="page">
      <div style={{ maxWidth: 420, margin: '3rem auto', padding: 24 }}>
        <div style={{ background: '#fff', padding: 24, borderRadius: 8, boxShadow: '0 6px 18px rgba(0,0,0,0.06)' }}>
          <h1 style={{ margin: 0, marginBottom: 6 }}>DairyFarm</h1>
          <div style={{ color: '#6c757d', marginBottom: 18 }}>Sign in to your account</div>

          <form onSubmit={submit}>
            <label style={{ display: 'block', marginBottom: 6 }}>Username</label>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="Enter username"
              style={{ width: '100%', padding: 8, marginBottom: 12, borderRadius: 4, border: '1px solid #ddd' }}
            />

            <label style={{ display: 'block', marginBottom: 6 }}>Password</label>
            <div style={{ position: 'relative', marginBottom: 12 }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter password"
                style={{ width: '100%', padding: 8, borderRadius: 4, border: '1px solid #ddd' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(s => !s)}
                title={showPassword ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#666' }}
              >
                {showPassword ? '✕' : '✓'}
              </button>
            </div>

            <button type="submit" className="primary-btn" style={{ width: '100%', padding: '10px 12px' }}>Login</button>
          </form>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
            <button
              type="button"
              className="secondary-btn"
              style={{ marginRight: 8, padding: '6px 14px', borderRadius: 4, border: '1px solid #2563eb', background: '#fff', color: '#2563eb', cursor: 'pointer' }}
              onClick={() => navigate('/register-manager')}
            >
              Register as a Manager
            </button>
            <button
              type="button"
              className="secondary-btn"
              style={{ marginLeft: 8, padding: '6px 14px', borderRadius: 4, border: '1px solid #2563eb', background: '#fff', color: '#2563eb', cursor: 'pointer' }}
              onClick={() => navigate('/forgot-password')}
            >
              Forgot Password?
            </button>
          </div>

          {error && (
            <div className="error-message" style={{ backgroundColor: '#FEE2E2', border: '1px solid #DC2626', color: '#991B1B', padding: '12px', borderRadius: '4px', marginTop: '16px', textAlign: 'center' }}>
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
