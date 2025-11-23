import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import './register-farmer.css';

export default function RegisterManager() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    username: '',
    password: '',
    confirmPassword: '',
    email: '',
    telephone: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = e => {
    const { name, value } = e.target;
    // auto-generate username from name when typing name
    if (name === 'name') {
      const generatedUsername = value.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 12);
      setForm(prev => ({ ...prev, name: value, username: prev.username || generatedUsername }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
    setError(null);
  };

  const validate = () => {
    if (!form.name || !form.username || !form.password || !form.confirmPassword || !form.telephone) {
      setError('Please fill all required fields (name, username, password and telephone)');
      return false;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }
    if (form.email && !/^[^\s@]+@[^^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError('Invalid email address');
      return false;
    }
    // Kenya phone number: accept 07XXXXXXXX or 01XXXXXXXX
    const phoneRegex = /^0(?:7\d{8}|1\d{8})$/;
    if (!phoneRegex.test(form.telephone)) {
      setError('Please enter a valid Kenya phone number (e.g., 07XXXXXXXX or 01XXXXXXXX)');
      return false;
    }
    return true;
  };

  const submit = async e => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!validate()) return;

    setLoading(true);
    try {
      // Split full name into parts for backend compatibility
      const parts = form.name.trim().split(/\s+/);
      const firstName = parts[0] || '';
      const lastName = parts.length > 1 ? parts.slice(-1)[0] : '';
      const middleName = parts.length > 2 ? parts.slice(1, -1).join(' ') : '';

      const payload = {
        firstName,
        middleName,
        lastName,
        username: form.username,
        password: form.password,
        confirmPassword: form.confirmPassword,
        email: form.email || undefined,
        telephone: form.telephone
      };

      const res = await api.post('/auth/register-manager', payload);
      // api.request returns parsed JSON like { success: true, data: {...} } or { success: false, message: '...' }
      if (res && res.success) {
        setSuccess('Manager registered successfully. You may now sign in.');
        // redirect to login after short delay
        setTimeout(() => navigate('/login'), 1200);
      } else {
        setError(res?.message || res?.data?.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to register manager');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h2>Register New Manager</h2>
      <form className="form" onSubmit={submit}>
        <label>Full name</label>
        <input name="name" value={form.name} onChange={handleChange} required />

        <label>Telephone (Kenya)</label>
        <input name="telephone" value={form.telephone} onChange={handleChange} placeholder="e.g. 07XXXXXXXX or 01XXXXXXXX" required />

        <label>Email address</label>
        <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="Enter email address" />

        <label>Username</label>
        <input name="username" value={form.username} onChange={handleChange} required />

        <label>Password</label>
        <div style={{ position: 'relative', marginBottom: '12px' }}>
          <input 
            name="password" 
            type={showPassword ? 'text' : 'password'} 
            value={form.password} 
            onChange={handleChange} 
            required 
            style={{ width: '100%', paddingRight: '40px' }}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '16px',
              padding: '4px 8px',
              color: '#666'
            }}
            title={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? '✕' : '✓'}
          </button>
        </div>

        <label>Confirm Password</label>
        <div style={{ position: 'relative', marginBottom: '12px' }}>
          <input 
            name="confirmPassword" 
            type={showConfirmPassword ? 'text' : 'password'} 
            value={form.confirmPassword} 
            onChange={handleChange} 
            required 
            style={{ width: '100%', paddingRight: '40px' }}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '16px',
              padding: '4px 8px',
              color: '#666'
            }}
            title={showConfirmPassword ? 'Hide password' : 'Show password'}
          >
            {showConfirmPassword ? '✕' : '✓'}
          </button>
        </div>

        <div style={{ marginTop: 12 }}>
          <button className="primary-btn" type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register Manager'}</button>
          <button type="button" className="secondary-btn" onClick={() => { setForm({ name: '', username: '', password: '', confirmPassword: '', telephone: '', email: '' }); setError(null); setSuccess(null); }} style={{ marginLeft: 8 }}>Reset</button>
        </div>

        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
      </form>
    </div>
  );
}
