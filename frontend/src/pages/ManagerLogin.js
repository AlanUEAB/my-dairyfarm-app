import React, { useState, useContext } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import AuthContext from '../context/AuthContext';

export default function ManagerLogin() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const auth = useContext(AuthContext);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!identifier || !password) {
      setError('Please enter username/email and password');
      return;
    }
    try {
      const res = await api.post('/auth/login', { username: identifier, password });
      if (res && res.data && res.data.token && res.data.user) {
        auth.login(res.data.token, res.data.user);
        const destination = res.data.user.role === 'manager' ? '/admin' : '/dashboard';
        navigate(destination, { replace: true });
      } else {
        setError('Invalid login response');
      }
    } catch (err) {
      setError(err.message || 'Login failed');
    }
  };

  return (
    <div className="page">
      <div className="welcome">
        <h1>DairyFarm - Manager Login</h1>
      </div>
      <form className="form" onSubmit={submit}>
        <label>Username or Email</label>
        <input value={identifier} onChange={e => setIdentifier(e.target.value)} placeholder="Enter your username or email" />

        <label>Password</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" />

        <button type="submit" className="primary-btn">Login</button>
        <div style={{ marginTop: 8 }}>
          <a href="/forgot-password">Forgot Password?</a>
        </div>
        {error && <div className="error-message" style={{ marginTop: 12 }}>{error}</div>}
      </form>
    </div>
  );
}
